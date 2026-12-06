"""Dashboard web: lihat riwayat/statistik/papan peringkat, dan sekarang
juga bisa langsung mengerjakan kuis lewat browser. Baca & tulis ke SQLite
yang sama dipakai bot Telegram, jadi progres dari web dan bot tergabung
di satu tempat untuk user yang sama.
"""
import io
import json
import os
import secrets
import sys
import time

from flask import Flask, Response, abort, redirect, render_template, request, session, url_for

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from bot.config import CATEGORIES, TIME_LIMITS  # noqa: E402
from bot.question_bank import sample_questions, compute_domain_matrix  # noqa: E402
from db import database as db  # noqa: E402
from generators import mbti, personality  # noqa: E402
from dashboard.cpns_routes import cpns_bp  # noqa: E402

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "dev-secret-ubah-saat-production")
app.register_blueprint(cpns_bp)

# state kuis yang sedang berjalan, disimpan di memori proses (bukan di DB)
# selama sesi berlangsung -- key = token acak yang disimpan di cookie sesi user.
_QUIZ_STATE = {}
_MBTI_STATE = {}
_PERSONALITY_STATE = {}

# urutan warna kategorikal tetap (slot 1-8 dari palet referensi dataviz)
_CATEGORY_COLOR_ORDER = ["gk", "ipa", "verbal", "math", "figural", "personality"]
_SERIES_COLORS = {
    "gk": "var(--series-1)",
    "ipa": "var(--series-2)",
    "verbal": "var(--series-3)",
    "math": "var(--series-4)",
    "figural": "var(--series-5)",
    "personality": "var(--series-6)",
    "mbti": "var(--series-5)",
}
_TRAIT_COLORS = {"D": "var(--series-1)", "I": "var(--series-2)", "S": "var(--series-3)", "C": "var(--series-4)"}


@app.route("/")
def index():
    users = db.list_users()
    active_categories = set(db.get_leaderboard_categories())
    leaderboards = []
    for key, meta in CATEGORIES.items():
        if key not in active_categories:
            continue
        rows = db.get_leaderboard(category=key, limit=10)
        if rows:
            leaderboards.append({
                "key": key, "label": meta["label"], "icon": meta["icon"], "rows": rows,
            })
    return render_template("index.html", users=users, leaderboards=leaderboards)


@app.route("/user/<int:user_id>")
def user_detail(user_id):
    user = db.get_user(user_id)
    if not user:
        abort(404)

    history = db.get_user_history(user_id, limit=10)
    stats = db.get_category_stats(user_id)
    trend_rows = db.get_score_trend(user_id)
    personality_result = db.get_latest_personality_result(user_id, test_type="DISC")
    mbti_result = db.get_latest_personality_result(user_id, test_type="MBTI")

    total_sessions = len(history)
    scored = [h["score"] for h in history if h["score"] is not None]
    avg_score = round(sum(scored) / len(scored), 1) if scored else None
    weakest = stats[0] if stats else None

    # siapkan data bar chart akurasi subkategori (urut dari yang paling lemah)
    accuracy_bars = [{"label": s["subcategory"], "value": s["accuracy"], "n": s["total"]} for s in stats]

    # siapkan data line chart tren skor per kategori (x = urutan percobaan ke-n)
    per_category_scores = {}
    for row in trend_rows:
        per_category_scores.setdefault(row["category"], []).append(row["score"])

    chart_w, chart_h, pad = 480, 200, 24
    max_n = max((len(v) for v in per_category_scores.values()), default=1)
    series_list = []
    for cat_key in _CATEGORY_COLOR_ORDER:
        scores = per_category_scores.get(cat_key)
        if not scores:
            continue
        n = len(scores)
        points = []
        for i, sc in enumerate(scores):
            x = pad + (i / max(1, max_n - 1)) * (chart_w - 2 * pad) if max_n > 1 else chart_w / 2
            y = pad + (1 - sc / 100) * (chart_h - 2 * pad)
            points.append(f"{x:.1f},{y:.1f}")
        series_list.append({
            "key": cat_key,
            "label": CATEGORIES.get(cat_key, {}).get("label", cat_key),
            "color": _SERIES_COLORS.get(cat_key, "var(--series-1)"),
            "points": " ".join(points),
            "last_score": scores[-1],
        })

    personality_bars = None
    if personality_result:
        percentages = json.loads(personality_result["percentages_json"])
        personality_bars = [
            {"trait": t, "value": percentages.get(t, 0), "color": _TRAIT_COLORS[t]}
            for t in ["D", "I", "S", "C"]
        ]

    mbti_bars = None
    mbti_type = None
    mbti_profile = None
    if mbti_result:
        mbti_type = mbti_result["dominant_traits"]
        percentages = json.loads(mbti_result["percentages_json"])
        mbti_data = mbti.load_mbti_data()
        mbti_profile = mbti_data["types"].get(mbti_type)
        mbti_bars = []
        for dich_key in ["EI", "SN", "TF", "JP"]:
            pole_a, pole_b = mbti_data["dichotomies"][dich_key]["poles"]
            winner = pole_a if percentages.get(pole_a, 0) >= percentages.get(pole_b, 0) else pole_b
            mbti_bars.append({
                "label": mbti_data["dichotomies"][dich_key]["labels"][winner],
                "value": percentages.get(winner, 0),
                "color": _SERIES_COLORS.get("mbti", "var(--series-1)"),
            })

    return render_template(
        "user_detail.html",
        user=user,
        history=history,
        categories=CATEGORIES,
        total_sessions=total_sessions,
        avg_score=avg_score,
        weakest=weakest,
        accuracy_bars=accuracy_bars,
        series_list=series_list,
        chart_w=chart_w,
        chart_h=chart_h,
        personality_bars=personality_bars,
        personality_dominant=personality_result["dominant_traits"] if personality_result else None,
        mbti_bars=mbti_bars,
        mbti_type=mbti_type,
        mbti_profile=mbti_profile,
        mbti_career_disclaimer=mbti.load_mbti_data()["career_disclaimer"] if mbti_result else None,
        mbti_famous_disclaimer=mbti.load_mbti_data()["famous_examples_disclaimer"] if mbti_result else None,
    )


# ---------------------------------------------------------------------------
# Kuis interaktif lewat browser
# ---------------------------------------------------------------------------

def _current_quiz():
    token = session.get("quiz_token")
    if not token or token not in _QUIZ_STATE:
        return None, None
    return token, _QUIZ_STATE[token]


@app.route("/play", methods=["GET"])
def play_home():
    if not session.get("db_user_id"):
        return render_template("play_name.html")
    return render_template(
        "play_setup.html",
        categories=CATEGORIES,
        display_name=session.get("display_name"),
    )


@app.route("/play/name", methods=["POST"])
def play_set_name():
    name = request.form.get("name", "").strip()
    if name:
        session["db_user_id"] = db.get_or_create_web_user(name)
        session["display_name"] = name
    return redirect(url_for("play_home"))


@app.route("/play/logout", methods=["POST"])
def play_logout():
    session.clear()
    return redirect(url_for("play_home"))


@app.route("/play/start", methods=["POST"])
def play_start():
    db_user_id = session.get("db_user_id")
    if not db_user_id:
        return redirect(url_for("play_home"))

    category_key = request.form["category"]
    meta = CATEGORIES[category_key]
    if meta.get("fixed"):
        difficulty = meta["fixed_difficulty"]
        count = meta["fixed_count"]
    else:
        difficulty = request.form["difficulty"]
        count = int(request.form["count"])

    questions = sample_questions(category_key, difficulty, count, db_user_id=db_user_id)
    db_session_id = db.start_session(db_user_id, category=category_key, difficulty=difficulty)

    token = secrets.token_hex(16)
    _QUIZ_STATE[token] = {
        "db_user_id": db_user_id,
        "db_session_id": db_session_id,
        "category_key": category_key,
        "questions": questions,
        "index": 0,
        "correct": 0,
        "question_start_time": time.time(),
        "finished": False,
    }
    session["quiz_token"] = token
    return redirect(url_for("play_quiz"))


@app.route("/play/quiz", methods=["GET"])
def play_quiz():
    token, state = _current_quiz()
    if not state:
        return redirect(url_for("play_home"))
    if state["finished"]:
        return redirect(url_for("play_summary"))

    q = state["questions"][state["index"]]
    if q.get("study_content") and state.get("study_shown_index") != state["index"]:
        return redirect(url_for("play_quiz_study"))

    state["question_start_time"] = time.time()
    time_limit = TIME_LIMITS.get(q["difficulty"], 45)

    return render_template(
        "play_quiz.html",
        q=q,
        index=state["index"],
        total=len(state["questions"]),
        time_limit=time_limit,
        category_key=state["category_key"],
        category_label=CATEGORIES[state["category_key"]]["label"],
        category_icon=CATEGORIES[state["category_key"]]["icon"],
    )


@app.route("/play/quiz/study", methods=["GET"])
def play_quiz_study():
    token, state = _current_quiz()
    if not state:
        return redirect(url_for("play_home"))
    if state["finished"]:
        return redirect(url_for("play_summary"))

    q = state["questions"][state["index"]]
    if not q.get("study_content"):
        return redirect(url_for("play_quiz"))

    state["study_shown_index"] = state["index"]
    return render_template(
        "play_quiz_study.html",
        q=q,
        index=state["index"],
        total=len(state["questions"]),
        category_key=state["category_key"],
        category_label=CATEGORIES[state["category_key"]]["label"],
        category_icon=CATEGORIES[state["category_key"]]["icon"],
    )


@app.route("/play/quiz/image/<which>")
def play_quiz_image(which):
    token, state = _current_quiz()
    if not state:
        abort(404)
    q = state["questions"][state["index"]]
    key = "prompt_image" if which == "prompt" else "options_image"
    data = q.get(key)
    if not data:
        abort(404)
    return Response(data, mimetype="image/png")


@app.route("/play/quiz/answer", methods=["POST"])
def play_quiz_answer():
    token, state = _current_quiz()
    if not state:
        return redirect(url_for("play_home"))

    q = state["questions"][state["index"]]
    timed_out = request.form.get("timeout") == "1"
    time_taken = round(time.time() - state["question_start_time"], 1)
    choice = request.form.get("choice")

    if timed_out or choice is None:
        is_correct = False
        timed_out = True
    elif q["type"] in ("text", "image_text", "study_text"):
        is_correct = q["options"][int(choice)] == q["answer"]
    else:
        is_correct = choice == q["answer_label"]

    db.record_answer(
        state["db_session_id"], is_correct, subcategory=q["subcategory"], difficulty=q["difficulty"],
        question_text=q["question"], time_taken_seconds=time_taken,
    )
    if is_correct:
        state["correct"] += 1

    correct_answer = q["answer"] if q["type"] in ("text", "image_text", "study_text") else q["answer_label"]
    feedback = {
        "is_correct": is_correct,
        "timed_out": timed_out,
        "correct_answer": correct_answer,
        "explanation": q["explanation"],
    }

    state["index"] += 1
    is_last = state["index"] >= len(state["questions"])
    if is_last:
        state["summary"] = db.finish_session(state["db_session_id"])
        if state["category_key"] == "iq":
            state["domain_matrix"] = compute_domain_matrix(state["db_session_id"])
            state["tiu_score"] = state["summary"]["correct"] * 5
            state["tiu_max"] = state["summary"]["total"] * 5
        state["finished"] = True

    return render_template("play_feedback.html", feedback=feedback, is_last=is_last)


@app.route("/play/quiz/summary")
def play_summary():
    token, state = _current_quiz()
    if not state or not state.get("finished"):
        return redirect(url_for("play_home"))
    summary = state["summary"]
    domain_matrix = state.get("domain_matrix")
    tiu_score = state.get("tiu_score")
    tiu_max = state.get("tiu_max")
    del _QUIZ_STATE[token]
    session.pop("quiz_token", None)
    return render_template(
        "play_summary.html", summary=summary, domain_matrix=domain_matrix,
        tiu_score=tiu_score, tiu_max=tiu_max,
    )


# ---------------------------------------------------------------------------
# Tes IQ format TIU (skor seperti kuis lain, tapi jumlah soal & kesulitan tetap)
# ---------------------------------------------------------------------------

@app.route("/play/iq", methods=["GET"])
def iq_home():
    if not session.get("db_user_id"):
        return render_template("play_name.html")
    return render_template("iq_start.html", display_name=session.get("display_name"))


@app.route("/play/iq/start", methods=["POST"])
def iq_start():
    db_user_id = session.get("db_user_id")
    if not db_user_id:
        return redirect(url_for("play_home"))

    meta = CATEGORIES["iq"]
    questions = sample_questions("iq", meta["fixed_difficulty"], meta["fixed_count"], db_user_id=db_user_id)
    db_session_id = db.start_session(db_user_id, category="iq", difficulty=meta["fixed_difficulty"])

    token = secrets.token_hex(16)
    _QUIZ_STATE[token] = {
        "db_user_id": db_user_id,
        "db_session_id": db_session_id,
        "category_key": "iq",
        "questions": questions,
        "index": 0,
        "correct": 0,
        "question_start_time": time.time(),
        "finished": False,
    }
    session["quiz_token"] = token
    return redirect(url_for("play_quiz"))


# ---------------------------------------------------------------------------
# Tes MBTI interaktif lewat browser (non-skor, forced-choice)
# ---------------------------------------------------------------------------

def _current_mbti():
    token = session.get("mbti_token")
    if not token or token not in _MBTI_STATE:
        return None, None
    return token, _MBTI_STATE[token]


@app.route("/play/mbti", methods=["GET"])
def mbti_home():
    if not session.get("db_user_id"):
        return render_template("play_name.html")
    data = mbti.load_mbti_data()
    return render_template("mbti_start.html", note=data["note"], display_name=session.get("display_name"))


@app.route("/play/mbti/start", methods=["POST"])
def mbti_start():
    db_user_id = session.get("db_user_id")
    if not db_user_id:
        return redirect(url_for("play_home"))

    items = mbti.get_session_items()
    db_session_id = db.start_session(db_user_id, category="mbti", difficulty=None)

    token = secrets.token_hex(16)
    _MBTI_STATE[token] = {
        "db_user_id": db_user_id,
        "db_session_id": db_session_id,
        "items": items,
        "index": 0,
        "chosen_indexes": [None] * len(items),
    }
    session["mbti_token"] = token
    return redirect(url_for("mbti_item"))


@app.route("/play/mbti/item", methods=["GET"])
def mbti_item():
    token, state = _current_mbti()
    if not state:
        return redirect(url_for("mbti_home"))
    total = len(state["items"])
    frontier = min(state["index"], total - 1)
    requested = request.args.get("i", type=int)
    index = frontier if requested is None else max(0, min(requested, frontier))

    item = state["items"][index]
    chosen = state["chosen_indexes"][index]
    prev_url = url_for("mbti_item", i=index - 1) if index > 0 else None
    next_url = None
    if chosen is not None:
        next_url = url_for("mbti_result") if index + 1 >= total else url_for("mbti_item", i=index + 1)

    return render_template(
        "mbti_item.html", item=item, index=index, total=total, chosen=chosen,
        prev_url=prev_url, next_url=next_url,
    )


@app.route("/play/mbti/answer", methods=["POST"])
def mbti_answer():
    token, state = _current_mbti()
    if not state:
        return redirect(url_for("mbti_home"))
    index = int(request.form.get("index"))
    opt_idx = int(request.form.get("option_idx"))
    state["chosen_indexes"][index] = opt_idx
    total = len(state["items"])
    if index >= state["index"]:
        state["index"] = min(index + 1, total)
    if index + 1 >= total:
        return redirect(url_for("mbti_result"))
    return redirect(url_for("mbti_item", i=index + 1))


@app.route("/play/mbti/result")
def mbti_result():
    token, state = _current_mbti()
    if not state or any(p is None for p in state["chosen_indexes"]):
        return redirect(url_for("mbti_home"))

    result = mbti.score_responses(state["items"], state["chosen_indexes"])
    pole_percentages = {}
    for dr in result["dichotomy_results"].values():
        pole_percentages.update(dr["percentages"])
    db.save_personality_result(
        state["db_user_id"], state["db_session_id"], pole_percentages, result["type"], test_type="MBTI",
    )
    del _MBTI_STATE[token]
    session.pop("mbti_token", None)
    return render_template("mbti_result.html", result=result)


# ---------------------------------------------------------------------------
# Tes Kepribadian (DISC) interaktif lewat browser (non-skor, forced-choice)
# ---------------------------------------------------------------------------

def _current_personality():
    token = session.get("personality_token")
    if not token or token not in _PERSONALITY_STATE:
        return None, None
    return token, _PERSONALITY_STATE[token]


@app.route("/play/personality", methods=["GET"])
def personality_home():
    if not session.get("db_user_id"):
        return render_template("play_name.html")
    data = personality.load_personality_data()
    return render_template("personality_start.html", note=data["note"], display_name=session.get("display_name"))


@app.route("/play/personality/start", methods=["POST"])
def personality_start():
    db_user_id = session.get("db_user_id")
    if not db_user_id:
        return redirect(url_for("play_home"))

    items = personality.get_session_items()
    db_session_id = db.start_session(db_user_id, category="personality", difficulty=None)

    token = secrets.token_hex(16)
    _PERSONALITY_STATE[token] = {
        "db_user_id": db_user_id,
        "db_session_id": db_session_id,
        "items": items,
        "index": 0,
        "chosen_indexes": [None] * len(items),
    }
    session["personality_token"] = token
    return redirect(url_for("personality_item"))


@app.route("/play/personality/item", methods=["GET"])
def personality_item():
    token, state = _current_personality()
    if not state:
        return redirect(url_for("personality_home"))
    total = len(state["items"])
    frontier = min(state["index"], total - 1)
    requested = request.args.get("i", type=int)
    index = frontier if requested is None else max(0, min(requested, frontier))

    item = state["items"][index]
    chosen = state["chosen_indexes"][index]
    prev_url = url_for("personality_item", i=index - 1) if index > 0 else None
    next_url = None
    if chosen is not None:
        next_url = url_for("personality_result") if index + 1 >= total else url_for("personality_item", i=index + 1)

    return render_template(
        "personality_item.html", item=item, index=index, total=total, chosen=chosen,
        prev_url=prev_url, next_url=next_url,
    )


@app.route("/play/personality/answer", methods=["POST"])
def personality_answer():
    token, state = _current_personality()
    if not state:
        return redirect(url_for("personality_home"))
    index = int(request.form.get("index"))
    opt_idx = int(request.form.get("option_idx"))
    state["chosen_indexes"][index] = opt_idx
    total = len(state["items"])
    if index >= state["index"]:
        state["index"] = min(index + 1, total)
    if index + 1 >= total:
        return redirect(url_for("personality_result"))
    return redirect(url_for("personality_item", i=index + 1))


@app.route("/play/personality/result")
def personality_result():
    token, state = _current_personality()
    if not state or any(p is None for p in state["chosen_indexes"]):
        return redirect(url_for("personality_home"))

    chosen_traits = [item["options"][idx]["trait"] for item, idx in zip(state["items"], state["chosen_indexes"])]
    result = personality.score_responses(state["items"], chosen_traits)
    db.save_personality_result(
        state["db_user_id"], state["db_session_id"], result["percentages"], result["dominant_traits"],
    )
    del _PERSONALITY_STATE[token]
    session.pop("personality_token", None)
    return render_template("personality_result.html", result=result, trait_colors=_TRAIT_COLORS)


if __name__ == "__main__":
    db.init_db()
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
