-- Skema database progres user untuk psikotes-bot

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id INTEGER UNIQUE NOT NULL,
    username TEXT,
    first_name TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    category TEXT NOT NULL,          -- pengetahuan_umum | ipa_dasar | verbal_reasoning | matematika_logika | figural | kepribadian
    subcategory TEXT,                -- opsional, misal 'ibu_kota' atau 'aritmatika'
    difficulty TEXT,                 -- mudah | sedang | sulit | campuran
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    score REAL,                      -- persentase 0-100, NULL untuk sesi kepribadian
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at TEXT
);

CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id),
    subcategory TEXT,
    difficulty TEXT,
    question_text TEXT,
    is_correct INTEGER NOT NULL,     -- 0/1
    time_taken_seconds REAL,
    answered_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS personality_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    session_id INTEGER NOT NULL REFERENCES sessions(id),
    percentages_json TEXT NOT NULL,
    dominant_traits TEXT NOT NULL,   -- DISC: huruf dominan dipisah koma. MBTI: 4-huruf tipe (mis. INFJ).
    test_type TEXT NOT NULL DEFAULT 'DISC',  -- 'DISC' atau 'MBTI'
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_answers_session ON answers(session_id);
CREATE INDEX IF NOT EXISTS idx_answers_subcategory ON answers(subcategory);
