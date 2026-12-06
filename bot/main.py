"""Bot Telegram untuk latihan tes potensi/psikotes kantor.

Alur: /start -> pilih kategori -> pilih kesulitan -> pilih jumlah soal
-> kerjakan soal bertimer -> ringkasan skor & pembahasan.
Kategori Tes Kepribadian punya alur terpisah (tanpa timer, tanpa skor benar/salah).
"""
import asyncio
import io
import logging
import os
import time

from dotenv import load_dotenv
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update
from telegram.constants import ParseMode
from telegram.ext import (
    ApplicationBuilder,
    CallbackQueryHandler,
    CommandHandler,
    ContextTypes,
)

from bot.config import CATEGORIES, TIME_LIMITS
from bot.question_bank import sample_questions, compute_domain_matrix
from db import database as db
from generators import personality, mbti

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

load_dotenv()
TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN")


# ---------------------------------------------------------------------------
# Menu builders
# ---------------------------------------------------------------------------

def _main_menu_keyboard():
    rows = []
    for key, meta in CATEGORIES.items():
        rows.append([InlineKeyboardButton(meta["label"], callback_data=f"menu:{key}")])
    rows.append([InlineKeyboardButton("Riwayat & Statistik Saya", callback_data="history")])
    rows.append([InlineKeyboardButton("Papan Peringkat", callback_data="leaderboard")])
    return InlineKeyboardMarkup(rows)


def _answer_keyboard_text(options):
    rows = [[InlineKeyboardButton(opt, callback_data=f"ans:{i}")] for i, opt in enumerate(options)]
    return InlineKeyboardMarkup(rows)


def _answer_keyboard_image():
    rows = [[InlineKeyboardButton(letter, callback_data=f"ans:{letter}") for letter in ["A", "B", "C", "D"]]]
    return InlineKeyboardMarkup(rows)


def _personality_keyboard(options):
    rows = [[InlineKeyboardButton(opt["text"], callback_data=f"pans:{opt['trait']}")] for opt in options]
    return InlineKeyboardMarkup(rows)


def _mbti_keyboard(index, item, chosen_opt_idx):
    rows = []
    for opt_idx, opt in enumerate(item["options"]):
        label = opt["text"]
        if chosen_opt_idx == opt_idx:
            label = f"✅ {label}"
        rows.append([InlineKeyboardButton(label, callback_data=f"mbans:{index}:{opt_idx}")])
    nav_row = []
    if index > 0:
        nav_row.append(InlineKeyboardButton("⬅️ Kembali", callback_data=f"mbback:{index}"))
    if chosen_opt_idx is not None:
        nav_row.append(InlineKeyboardButton("Lanjut ➡️", callback_data=f"mbnext:{index}"))
    if nav_row:
        rows.append(nav_row)
    return InlineKeyboardMarkup(rows)


# ---------------------------------------------------------------------------
# Command handlers
# ---------------------------------------------------------------------------

async def start_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE):
    tg_user = update.effective_user
    db.get_or_create_user(tg_user.id, username=tg_user.username, first_name=tg_user.first_name)
    text = (
        "Selamat datang di *Bot Latihan Tes Potensi*!\n\n"
        "Pilih kategori soal yang ingin kamu latih:"
    )
    await update.message.reply_text(text, reply_markup=_main_menu_keyboard(), parse_mode=ParseMode.MARKDOWN)


async def history_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE):
    tg_user = update.effective_user
    db_user_id = db.get_or_create_user(tg_user.id, username=tg_user.username, first_name=tg_user.first_name)
    await _show_history(update.effective_chat.id, db_user_id, context, edit=False)


async def leaderboard_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await _show_leaderboard(update.effective_chat.id, context, edit=False)


# ---------------------------------------------------------------------------
# Callback query router
# ---------------------------------------------------------------------------

async def callback_router(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    data = query.data
    chat_id = update.effective_chat.id
    tg_user = update.effective_user
    tg_id = tg_user.id
    db_user_id = db.get_or_create_user(tg_id, username=tg_user.username, first_name=tg_user.first_name)

    if data == "menu:main":
        await query.edit_message_text(
            "Pilih kategori soal yang ingin kamu latih:", reply_markup=_main_menu_keyboard()
        )
        return

    if data == "history":
        await _show_history(chat_id, db_user_id, context, edit=True, query=query)
        return

    if data == "leaderboard":
        await _show_leaderboard(chat_id, context, edit=True, query=query)
        return

    if data.startswith("menu:"):
        category_key = data.split(":", 1)[1]
        meta = CATEGORIES[category_key]
        if category_key == "personality":
            await _start_personality_session(chat_id, tg_id, db_user_id, context)
            return
        if category_key == "mbti":
            await _start_mbti_session(chat_id, tg_id, db_user_id, context)
            return
        await _start_quiz_session(
            chat_id, tg_id, db_user_id, category_key,
            meta["fixed_difficulty"], meta["fixed_count"], context,
        )
        return

    if data.startswith("ans:"):
        chosen = data.split(":", 1)[1]
        await _process_answer(context, chat_id, tg_id, chosen_token=chosen, timed_out=False)
        return

    if data.startswith("pans:"):
        trait = data.split(":", 1)[1]
        await _process_personality_answer(context, chat_id, tg_id, trait)
        return

    if data.startswith("mbans:"):
        _, index, opt_idx = data.split(":")
        await _process_mbti_answer(context, chat_id, tg_id, int(index), int(opt_idx))
        return

    if data.startswith("mbback:"):
        index = int(data.split(":", 1)[1])
        await _process_mbti_back(context, chat_id, tg_id, index)
        return

    if data.startswith("mbnext:"):
        index = int(data.split(":", 1)[1])
        await _process_mbti_next(context, chat_id, tg_id, index)
        return


# ---------------------------------------------------------------------------
# Sesi kuis (kategori berskor)
# ---------------------------------------------------------------------------

async def _start_quiz_session(chat_id, tg_id, db_user_id, category_key, difficulty, count, context):
    questions = sample_questions(category_key, difficulty, count, db_user_id=db_user_id)
    session_id = db.start_session(db_user_id, category=category_key, difficulty=difficulty)

    context.user_data.clear()
    context.user_data.update({
        "mode": "quiz",
        "tg_id": tg_id,
        "category_key": category_key,
        "session_id": session_id,
        "db_user_id": db_user_id,
        "questions": questions,
        "index": 0,
        "correct": 0,
        "answered": True,  # akan diset False saat soal pertama dikirim
    })

    await context.bot.send_message(
        chat_id, f"Sesi dimulai: {CATEGORIES[category_key]['label']} ({count} soal, tingkat {difficulty}).\nSelamat mengerjakan!"
    )
    await _send_question(context, chat_id, tg_id)


async def _send_question(context, chat_id, tg_id):
    ud = context.application.user_data[tg_id]
    index = ud["index"]
    q = ud["questions"][index]
    ud["answered"] = False
    ud["current_question"] = q

    header = f"Soal {index + 1}/{len(ud['questions'])} ({q['difficulty']})\n\n"

    if q["type"] == "text":
        ud["question_start_time"] = time.time()
        text = header + q["question"]
        msg = await context.bot.send_message(chat_id, text, reply_markup=_answer_keyboard_text(q["options"]))
    elif q["type"] == "image_text":
        ud["question_start_time"] = time.time()
        await context.bot.send_photo(chat_id, photo=io.BytesIO(q["prompt_image"]))
        text = header + q["question"]
        msg = await context.bot.send_message(chat_id, text, reply_markup=_answer_keyboard_text(q["options"]))
    elif q["type"] == "study_text":
        study_seconds = q["study_seconds"]
        study_msg = await context.bot.send_message(
            chat_id,
            f"{header}🧠 HAFALKAN dalam {study_seconds:.0f} detik, soal muncul setelahnya:\n\n"
            f"『 {q['study_content']} 』",
        )
        await asyncio.sleep(study_seconds)
        try:
            await context.bot.delete_message(chat_id, study_msg.message_id)
        except Exception:
            pass  # abaikan kalau pesan sudah tidak ada/kadaluarsa untuk dihapus
        ud["question_start_time"] = time.time()
        text = header + q["question"]
        msg = await context.bot.send_message(chat_id, text, reply_markup=_answer_keyboard_text(q["options"]))
    else:
        ud["question_start_time"] = time.time()
        if q.get("prompt_image"):
            await context.bot.send_photo(chat_id, photo=io.BytesIO(q["prompt_image"]))
        caption = header + q["question"]
        msg = await context.bot.send_photo(
            chat_id, photo=io.BytesIO(q["options_image"]), caption=caption,
            reply_markup=_answer_keyboard_image(),
        )

    ud["current_message_id"] = msg.message_id

    difficulty = q["difficulty"]
    time_limit = TIME_LIMITS.get(difficulty, 45)
    job = context.job_queue.run_once(
        _timeout_callback, when=time_limit,
        data={"chat_id": chat_id, "tg_id": ud["tg_id"]},
        name=f"timeout_{chat_id}_{index}",
    )
    ud["timeout_job"] = job


async def _timeout_callback(context: ContextTypes.DEFAULT_TYPE):
    job_data = context.job.data
    chat_id = job_data["chat_id"]
    tg_id = job_data["tg_id"]
    await _process_answer(context, chat_id, tg_id, chosen_token=None, timed_out=True)


async def _process_answer(context, chat_id, tg_id, chosen_token, timed_out):
    ud = context.application.user_data[tg_id]
    if ud.get("mode") != "quiz" or ud.get("answered"):
        return
    ud["answered"] = True

    job = ud.get("timeout_job")
    if job is not None and not timed_out:
        job.schedule_removal()

    q = ud["current_question"]
    time_taken = round(time.time() - ud["question_start_time"], 1)

    if timed_out:
        is_correct = False
    elif q["type"] in ("text", "image_text", "study_text"):
        is_correct = q["options"][int(chosen_token)] == q["answer"]
    else:
        is_correct = chosen_token == q["answer_label"]

    db.record_answer(
        ud["session_id"], is_correct, subcategory=q["subcategory"], difficulty=q["difficulty"],
        question_text=q["question"], time_taken_seconds=time_taken,
    )

    if is_correct:
        ud["correct"] += 1
        feedback = "✅ Benar!"
    elif timed_out:
        correct_answer = q["answer"] if q["type"] in ("text", "image_text", "study_text") else q["answer_label"]
        feedback = f"⏰ Waktu habis! Jawaban yang benar: {correct_answer}"
    else:
        correct_answer = q["answer"] if q["type"] in ("text", "image_text", "study_text") else q["answer_label"]
        feedback = f"❌ Kurang tepat. Jawaban yang benar: {correct_answer}"

    feedback += f"\n\n{q['explanation']}"
    await context.bot.send_message(chat_id, feedback)

    ud["index"] += 1
    if ud["index"] < len(ud["questions"]):
        await _send_question(context, chat_id, tg_id)
    else:
        await _finish_quiz_session(context, chat_id, tg_id)


async def _finish_quiz_session(context, chat_id, tg_id):
    ud = context.application.user_data[tg_id]
    summary = db.finish_session(ud["session_id"])
    text = (
        f"*Sesi selesai!*\n\n"
        f"Skor: {summary['correct']}/{summary['total']} benar "
        f"({summary['score']}%)\n\n"
        "Ketik /riwayat untuk melihat statistik & kelemahan per kategori, "
        "atau /start untuk mulai sesi baru."
    )
    await context.bot.send_message(chat_id, text, parse_mode=ParseMode.MARKDOWN)

    if ud.get("category_key") == "iq":
        matrix = compute_domain_matrix(ud["session_id"])
        tiu_score = summary["correct"] * 5
        tiu_max = summary["total"] * 5
        lines = [
            f"*Skor gaya TIU:* {tiu_score}/{tiu_max} (tiap jawaban benar = 5 poin, seperti penilaian TIU CPNS asli)",
            "\n*Matriks hasil per domain:*",
        ]
        for m in matrix:
            if m["total"] == 0:
                continue
            lines.append(f"- {m['label']}: {m['accuracy']}% ({m['correct']}/{m['total']})")
        lines.append(
            "\nCatatan: ini format latihan bergaya TIU (Tes Intelegensia Umum, meliputi Verbal, Numerik, "
            "dan Figural), BUKAN skor IQ standar (deviation IQ mean 100/SD 15), karena tidak ada sampel "
            "norma pembanding. Anggap saja sebagai peta kekuatan dan kelemahan relatif antar domain."
        )
        await context.bot.send_message(chat_id, "\n".join(lines), parse_mode=ParseMode.MARKDOWN)

    ud.clear()


# ---------------------------------------------------------------------------
# Sesi tes kepribadian (non-skor)
# ---------------------------------------------------------------------------

async def _start_personality_session(chat_id, tg_id, db_user_id, context):
    items = personality.get_session_items()
    session_id = db.start_session(db_user_id, category="personality", difficulty=None)

    context.user_data.clear()
    context.user_data.update({
        "mode": "personality",
        "tg_id": tg_id,
        "session_id": session_id,
        "db_user_id": db_user_id,
        "items": items,
        "index": 0,
        "chosen_traits": [],
    })

    await context.bot.send_message(
        chat_id,
        "Tes Kepribadian (DISC) dimulai. Ini BUKAN tes benar/salah — pilih pernyataan "
        "yang PALING menggambarkan dirimu dalam bekerja.",
    )
    await _send_personality_item(context, chat_id)


async def _send_personality_item(context, chat_id):
    ud = context.user_data
    index = ud["index"]
    item = ud["items"][index]
    text = f"({index + 1}/{len(ud['items'])}) {item['context']}"
    await context.bot.send_message(chat_id, text, reply_markup=_personality_keyboard(item["options"]))


async def _process_personality_answer(context, chat_id, tg_id, trait):
    ud = context.application.user_data[tg_id]
    if ud.get("mode") != "personality":
        return
    ud["chosen_traits"].append(trait)
    ud["index"] += 1
    if ud["index"] < len(ud["items"]):
        await _send_personality_item(context, chat_id)
    else:
        result = personality.score_responses(ud["items"], ud["chosen_traits"])
        db.save_personality_result(ud["db_user_id"], ud["session_id"], result["percentages"], result["dominant_traits"])
        text = personality.format_profile_text(result)
        await context.bot.send_message(chat_id, text)
        await context.bot.send_message(chat_id, "Ketik /start untuk kembali ke menu utama.")
        ud.clear()


# ---------------------------------------------------------------------------
# Sesi tes MBTI (non-skor)
# ---------------------------------------------------------------------------

async def _start_mbti_session(chat_id, tg_id, db_user_id, context):
    items = mbti.get_session_items()
    session_id = db.start_session(db_user_id, category="mbti", difficulty=None)

    context.application.user_data[tg_id] = {
        "mode": "mbti",
        "tg_id": tg_id,
        "session_id": session_id,
        "db_user_id": db_user_id,
        "items": items,
        "index": 0,
        "chosen_indexes": [None] * len(items),
        "message_id": None,
    }

    await context.bot.send_message(
        chat_id,
        "Tes MBTI (60 pertanyaan) dimulai. Ini BUKAN tes benar/salah dan BUKAN diagnosis "
        "klinis — pilih pernyataan yang PALING menggambarkan dirimu. Kamu bisa tekan "
        "'⬅️ Kembali' kapan saja untuk meninjau ulang atau mengganti jawaban sebelumnya.",
    )
    await _send_mbti_item(context, chat_id, tg_id, new_message=True)


async def _send_mbti_item(context, chat_id, tg_id, new_message=False):
    ud = context.application.user_data[tg_id]
    index = ud["index"]
    item = ud["items"][index]
    chosen = ud["chosen_indexes"][index]

    text = f"({index + 1}/{len(ud['items'])}) {item['context']}"
    if chosen is not None:
        text += "\n\n(Jawaban tersimpan. Pilih opsi lain untuk mengganti, atau tekan Lanjut)"
    markup = _mbti_keyboard(index, item, chosen)

    if new_message or not ud.get("message_id"):
        msg = await context.bot.send_message(chat_id, text, reply_markup=markup)
        ud["message_id"] = msg.message_id
    else:
        await context.bot.edit_message_text(
            text, chat_id=chat_id, message_id=ud["message_id"], reply_markup=markup,
        )


async def _process_mbti_answer(context, chat_id, tg_id, index, opt_idx):
    ud = context.application.user_data[tg_id]
    if ud.get("mode") != "mbti":
        return
    ud["chosen_indexes"][index] = opt_idx
    new_index = index + 1
    if new_index >= len(ud["items"]):
        await _finish_mbti_session(context, chat_id, tg_id)
    else:
        ud["index"] = new_index
        await _send_mbti_item(context, chat_id, tg_id)


async def _process_mbti_back(context, chat_id, tg_id, index):
    ud = context.application.user_data[tg_id]
    if ud.get("mode") != "mbti":
        return
    ud["index"] = max(0, index - 1)
    await _send_mbti_item(context, chat_id, tg_id)


async def _process_mbti_next(context, chat_id, tg_id, index):
    """Lanjut tanpa mengubah jawaban -- dipakai saat meninjau ulang soal yang
    sudah dijawab lewat tombol Kembali, supaya tidak perlu klik ulang."""
    ud = context.application.user_data[tg_id]
    if ud.get("mode") != "mbti":
        return
    new_index = index + 1
    if new_index >= len(ud["items"]):
        await _finish_mbti_session(context, chat_id, tg_id)
    else:
        ud["index"] = new_index
        await _send_mbti_item(context, chat_id, tg_id)


async def _finish_mbti_session(context, chat_id, tg_id):
    ud = context.application.user_data[tg_id]
    result = mbti.score_responses(ud["items"], ud["chosen_indexes"])
    pole_percentages = {}
    for dr in result["dichotomy_results"].values():
        pole_percentages.update(dr["percentages"])
    db.save_personality_result(
        ud["db_user_id"], ud["session_id"], pole_percentages, result["type"], test_type="MBTI",
    )
    text = mbti.format_profile_text(result)
    await context.bot.send_message(chat_id, text, parse_mode=ParseMode.MARKDOWN)
    await context.bot.send_message(chat_id, "Ketik /start untuk kembali ke menu utama.")
    ud.clear()


# ---------------------------------------------------------------------------
# Riwayat & papan peringkat
# ---------------------------------------------------------------------------

async def _show_history(chat_id, user_id, context, edit, query=None):
    history = db.get_user_history(user_id, limit=5)
    stats = db.get_category_stats(user_id)

    lines = ["*Riwayat 5 sesi terakhir:*"]
    if not history:
        lines.append("Belum ada sesi yang diselesaikan.")
    for h in history:
        score_text = f"{h['score']}%" if h["score"] is not None else "-"
        lines.append(f"- {CATEGORIES.get(h['category'], {}).get('label', h['category'])}: {score_text} ({h['correct_count']}/{h['total_questions']})")

    lines.append("\n*Subkategori yang perlu dilatih lagi:*")
    if not stats:
        lines.append("Belum cukup data.")
    for s in stats[:5]:
        lines.append(f"- {s['subcategory']}: akurasi {s['accuracy']}% ({s['correct']}/{s['total']})")

    text = "\n".join(lines)
    if edit and query:
        await query.edit_message_text(text, parse_mode=ParseMode.MARKDOWN, reply_markup=_main_menu_keyboard())
    else:
        await context.bot.send_message(chat_id, text, parse_mode=ParseMode.MARKDOWN, reply_markup=_main_menu_keyboard())


async def _show_leaderboard(chat_id, context, edit, query=None):
    active_categories = set(db.get_leaderboard_categories())
    lines = ["*Papan Peringkat per Kategori*"]
    lines.append("_(diurutkan berdasarkan akurasi tertimbang: total benar / total soal, bukan rata-rata sesi)_\n")

    any_data = False
    for key, meta in CATEGORIES.items():
        if key not in active_categories:
            continue
        rows = db.get_leaderboard(category=key, limit=5)
        if not rows:
            continue
        any_data = True
        lines.append(f"{meta['icon']} *{meta['label']}*")
        for i, r in enumerate(rows, start=1):
            name = r["username"] or r["first_name"] or "Anonim"
            lines.append(f"{i}. {name}: {r['avg_score']}% ({r['total_questions']} soal, {r['sessions_count']} sesi)")
        lines.append("")

    if not any_data:
        lines.append("Belum ada data.")

    text = "\n".join(lines)
    if edit and query:
        await query.edit_message_text(text, parse_mode=ParseMode.MARKDOWN, reply_markup=_main_menu_keyboard())
    else:
        await context.bot.send_message(chat_id, text, parse_mode=ParseMode.MARKDOWN, reply_markup=_main_menu_keyboard())


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def main():
    if not TOKEN:
        raise RuntimeError("TELEGRAM_BOT_TOKEN belum diatur. Isi file .env berdasarkan .env.example")

    db.init_db()

    app = ApplicationBuilder().token(TOKEN).build()
    app.add_handler(CommandHandler("start", start_cmd))
    app.add_handler(CommandHandler("riwayat", history_cmd))
    app.add_handler(CommandHandler("papanperingkat", leaderboard_cmd))
    app.add_handler(CallbackQueryHandler(callback_router))

    logger.info("Bot mulai polling...")
    app.run_polling()


if __name__ == "__main__":
    main()
