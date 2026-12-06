"""Helper akses SQLite untuk menyimpan progres user: sesi, jawaban, dan
hasil tes kepribadian. Dipakai oleh bot Telegram dan dashboard web.
"""
import json
import os
import random
import sqlite3
from contextlib import contextmanager

from dotenv import load_dotenv

load_dotenv()  # dimuat di sini juga supaya DB_PATH terbaca dari .env terlepas urutan import modul lain

_DB_DIR = os.path.dirname(__file__)
# DB_PATH bisa dioverride lewat env var (mis. arahkan ke Railway Volume seperti
# /data/psikotes.db) supaya data tidak hilang saat redeploy pada filesystem
# yang ephemeral. Default ke file lokal untuk pengembangan.
DB_PATH = os.environ.get("DB_PATH") or os.path.join(_DB_DIR, "psikotes.db")
_SCHEMA_PATH = os.path.join(_DB_DIR, "schema.sql")


def init_db(db_path=DB_PATH):
    conn = sqlite3.connect(db_path)
    with open(_SCHEMA_PATH, encoding="utf-8") as f:
        conn.executescript(f.read())
    # migrasi ringan untuk DB lama yang dibuat sebelum kolom test_type ada
    # (CREATE TABLE IF NOT EXISTS di atas tidak menambah kolom ke tabel lama)
    cols = {row[1] for row in conn.execute("PRAGMA table_info(personality_results)").fetchall()}
    if "test_type" not in cols:
        conn.execute("ALTER TABLE personality_results ADD COLUMN test_type TEXT NOT NULL DEFAULT 'DISC'")
    conn.commit()
    conn.close()


@contextmanager
def get_conn(db_path=DB_PATH):
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def get_or_create_user(telegram_id, username=None, first_name=None, db_path=DB_PATH):
    with get_conn(db_path) as conn:
        row = conn.execute("SELECT id FROM users WHERE telegram_id = ?", (telegram_id,)).fetchone()
        if row:
            return row["id"]
        cur = conn.execute(
            "INSERT INTO users (telegram_id, username, first_name) VALUES (?, ?, ?)",
            (telegram_id, username, first_name),
        )
        return cur.lastrowid


def get_or_create_web_user(name, db_path=DB_PATH):
    """User yang main lewat dashboard web (tanpa akun Telegram).

    Dicocokkan berdasarkan nama (case-insensitive) supaya progres tetap
    tergabung dengan akun yang sama walau pernah main lewat bot Telegram
    dengan nama yang sama. telegram_id diisi angka negatif sintetis
    (Telegram user id asli selalu positif) supaya tidak pernah bentrok.
    """
    with get_conn(db_path) as conn:
        row = conn.execute(
            "SELECT id FROM users WHERE LOWER(first_name) = LOWER(?) OR LOWER(username) = LOWER(?)",
            (name, name),
        ).fetchone()
        if row:
            return row["id"]
        synthetic_id = -random.randint(1, 2_000_000_000)
        cur = conn.execute(
            "INSERT INTO users (telegram_id, username, first_name) VALUES (?, NULL, ?)",
            (synthetic_id, name),
        )
        return cur.lastrowid


def start_session(user_id, category, subcategory=None, difficulty=None, db_path=DB_PATH):
    with get_conn(db_path) as conn:
        cur = conn.execute(
            "INSERT INTO sessions (user_id, category, subcategory, difficulty) VALUES (?, ?, ?, ?)",
            (user_id, category, subcategory, difficulty),
        )
        return cur.lastrowid


def record_answer(session_id, is_correct, subcategory=None, difficulty=None,
                   question_text=None, time_taken_seconds=None, db_path=DB_PATH):
    with get_conn(db_path) as conn:
        conn.execute(
            """INSERT INTO answers
               (session_id, subcategory, difficulty, question_text, is_correct, time_taken_seconds)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (session_id, subcategory, difficulty, question_text, int(is_correct), time_taken_seconds),
        )


def finish_session(session_id, db_path=DB_PATH):
    with get_conn(db_path) as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS total, SUM(is_correct) AS correct FROM answers WHERE session_id = ?",
            (session_id,),
        ).fetchone()
        total = row["total"] or 0
        correct = row["correct"] or 0
        score = round(correct / total * 100, 1) if total else None
        conn.execute(
            """UPDATE sessions
               SET total_questions = ?, correct_count = ?, score = ?, finished_at = datetime('now')
               WHERE id = ?""",
            (total, correct, score, session_id),
        )
        return {"total": total, "correct": correct, "score": score}


def save_personality_result(user_id, session_id, percentages, dominant_traits, test_type="DISC", db_path=DB_PATH):
    dominant_text = dominant_traits if isinstance(dominant_traits, str) else ",".join(dominant_traits)
    with get_conn(db_path) as conn:
        conn.execute(
            """INSERT INTO personality_results (user_id, session_id, percentages_json, dominant_traits, test_type)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, session_id, json.dumps(percentages), dominant_text, test_type),
        )
        conn.execute("UPDATE sessions SET finished_at = datetime('now') WHERE id = ?", (session_id,))


def get_answered_question_texts(user_id, category=None, categories=None, db_path=DB_PATH):
    """Kumpulan teks soal yang sudah pernah dijawab user, dipakai untuk
    menghindari soal statis yang sama berulang muncul di sesi berikutnya.

    `categories` (list) dipakai supaya soal yang pernah muncul lewat Tes IQ
    gabungan (kategori sesi = 'iq') juga dihitung sebagai "sudah dijawab"
    saat user main kategori tunggal (mis. 'gk') secara terpisah, dan
    sebaliknya -- tanpa ini, dua jalur itu tidak akan saling menyadari soal
    yang sama sudah pernah muncul."""
    cats = list(categories) if categories else ([category] if category else None)
    with get_conn(db_path) as conn:
        query = """SELECT DISTINCT a.question_text
                   FROM answers a JOIN sessions s ON a.session_id = s.id
                   WHERE s.user_id = ? AND a.question_text IS NOT NULL"""
        params = [user_id]
        if cats:
            placeholders = ", ".join("?" for _ in cats)
            query += f" AND s.category IN ({placeholders})"
            params.extend(cats)
        rows = conn.execute(query, params).fetchall()
        return {r["question_text"] for r in rows}


def get_session_answers(session_id, db_path=DB_PATH):
    """Semua jawaban dalam satu sesi (dipakai untuk membangun matriks hasil
    per domain pada Tes IQ gabungan)."""
    with get_conn(db_path) as conn:
        rows = conn.execute(
            "SELECT subcategory, is_correct FROM answers WHERE session_id = ?",
            (session_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def get_user_history(user_id, limit=10, db_path=DB_PATH):
    """Riwayat sesi kuis berskor saja -- sesi tes kepribadian (DISC/MBTI)
    sengaja dikecualikan karena sudah punya bagian tampilan tersendiri
    (bukan skor benar/salah) dan akan membingungkan kalau nyampur di sini."""
    with get_conn(db_path) as conn:
        rows = conn.execute(
            """SELECT id, category, subcategory, difficulty, total_questions, correct_count, score,
                      started_at, finished_at
               FROM sessions
               WHERE user_id = ? AND finished_at IS NOT NULL
                     AND category NOT IN ('personality', 'mbti')
               ORDER BY started_at DESC
               LIMIT ?""",
            (user_id, limit),
        ).fetchall()
        return [dict(r) for r in rows]


def get_category_stats(user_id, db_path=DB_PATH):
    """Akurasi per subkategori untuk mendeteksi kelemahan user."""
    with get_conn(db_path) as conn:
        rows = conn.execute(
            """SELECT a.subcategory,
                      COUNT(*) AS total,
                      SUM(a.is_correct) AS correct
               FROM answers a
               JOIN sessions s ON a.session_id = s.id
               WHERE s.user_id = ? AND a.subcategory IS NOT NULL
               GROUP BY a.subcategory
               ORDER BY (CAST(SUM(a.is_correct) AS REAL) / COUNT(*)) ASC""",
            (user_id,),
        ).fetchall()
        result = []
        for r in rows:
            accuracy = round(r["correct"] / r["total"] * 100, 1) if r["total"] else 0
            result.append({"subcategory": r["subcategory"], "total": r["total"],
                            "correct": r["correct"], "accuracy": accuracy})
        return result


def get_leaderboard(category=None, limit=10, db_path=DB_PATH):
    """Ranking berdasarkan akurasi tertimbang (total jawaban benar / total soal
    yang dikerjakan), BUKAN rata-rata skor per sesi -- supaya sesi dengan
    sedikit soal (mis. 10) tidak disamakan bobotnya dengan sesi yang
    mengerjakan lebih banyak soal (mis. 50). Opsional difilter per kategori
    supaya tiap kategori punya papan peringkatnya sendiri."""
    with get_conn(db_path) as conn:
        query = """SELECT u.id AS user_id, u.username, u.first_name,
                          SUM(s.correct_count) AS total_correct,
                          SUM(s.total_questions) AS total_questions,
                          ROUND(SUM(s.correct_count) * 100.0 / SUM(s.total_questions), 1) AS avg_score,
                          COUNT(*) AS sessions_count
                   FROM sessions s
                   JOIN users u ON s.user_id = u.id
                   WHERE s.score IS NOT NULL AND s.total_questions > 0"""
        params = []
        if category:
            query += " AND s.category = ?"
            params.append(category)
        query += " GROUP BY s.user_id ORDER BY avg_score DESC, total_questions DESC LIMIT ?"
        params.append(limit)
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


def get_leaderboard_categories(db_path=DB_PATH):
    """Daftar kategori yang punya minimal satu sesi berskor selesai, dipakai
    untuk menentukan papan peringkat kategori mana saja yang perlu
    ditampilkan (supaya tidak menampilkan tabel kosong)."""
    with get_conn(db_path) as conn:
        rows = conn.execute(
            """SELECT DISTINCT category FROM sessions
               WHERE score IS NOT NULL AND total_questions > 0"""
        ).fetchall()
        return [r["category"] for r in rows]


def list_users(db_path=DB_PATH):
    with get_conn(db_path) as conn:
        rows = conn.execute(
            "SELECT id, telegram_id, username, first_name FROM users ORDER BY created_at DESC"
        ).fetchall()
        return [dict(r) for r in rows]


def get_user(user_id, db_path=DB_PATH):
    with get_conn(db_path) as conn:
        row = conn.execute("SELECT id, telegram_id, username, first_name FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row) if row else None


def get_score_trend(user_id, db_path=DB_PATH):
    """Riwayat skor per sesi (diurutkan waktu) untuk digambar sebagai tren per kategori."""
    with get_conn(db_path) as conn:
        rows = conn.execute(
            """SELECT category, score, finished_at
               FROM sessions
               WHERE user_id = ? AND score IS NOT NULL
               ORDER BY finished_at ASC""",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]


def get_latest_personality_result(user_id, test_type="DISC", db_path=DB_PATH):
    with get_conn(db_path) as conn:
        row = conn.execute(
            """SELECT percentages_json, dominant_traits, created_at
               FROM personality_results
               WHERE user_id = ? AND test_type = ?
               ORDER BY created_at DESC
               LIMIT 1""",
            (user_id, test_type),
        ).fetchone()
        return dict(row) if row else None


if __name__ == "__main__":
    init_db()
    uid = get_or_create_user(12345, username="testuser", first_name="Test")
    sid = start_session(uid, category="matematika_logika", subcategory="aritmatika", difficulty="sedang")
    record_answer(sid, True, subcategory="aritmatika", difficulty="sedang", question_text="3 + 4 = ?", time_taken_seconds=4.2)
    record_answer(sid, False, subcategory="aritmatika", difficulty="sedang", question_text="12 x 3 = ?", time_taken_seconds=6.1)
    summary = finish_session(sid)
    print("Ringkasan sesi:", summary)
    print("Riwayat user:", get_user_history(uid))
    print("Statistik kategori:", get_category_stats(uid))
