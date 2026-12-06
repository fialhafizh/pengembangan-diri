"""Rute web Latihan CPNS: Simulasi SKD (TWK 30 + TIU 35) bergaya CAT BKN,
latihan per subtes, mode belajar per topik, halaman hasil + pembahasan,
dan ringkasan materi.

State ujian disimpan di memori proses (seperti kuis lain), key = token di
cookie sesi. Jawaban baru ditulis ke DB saat ujian diselesaikan.
"""
import secrets
import time

from flask import Blueprint, Response, abort, redirect, render_template, request, session, url_for

from bot import cpns_bank as bank
from db import database as db

cpns_bp = Blueprint("cpns", __name__, url_prefix="/cpns")
_STATE = {}

MODES = {
    "skd": {"label": "Simulasi SKD", "minutes": 60, "category": "cpns_skd"},
    "twk": {"label": "Latihan TWK", "minutes": 30, "category": "cpns_twk"},
    "tiu": {"label": "Latihan TIU", "minutes": 35, "category": "cpns_tiu"},
    "topik": {"label": "Mode Belajar", "minutes": None, "category": "cpns_topik"},
}
TOPIC_COUNT = 15


def _state():
    token = session.get("cpns_token")
    return _STATE.get(token) if token else None


def _seen(user_id):
    return db.get_answered_question_texts(user_id, categories=[m["category"] for m in MODES.values()])


def _remaining(st):
    if not st.get("deadline"):
        return None
    return max(0, int(st["deadline"] - time.time()))


@cpns_bp.route("/")
def home():
    if not session.get("db_user_id"):
        return render_template("play_name.html")
    stats = bank.bank_stats()
    topics = {s: [(sub, bank.sub_label(sub), n) for sub, n in sorted(stats[s]["per_sub"].items(), key=lambda x: -x[1])]
              for s in ("TWK", "TIU")}
    topics["TIU"].append(("figural", bank.sub_label("figural"), "∞"))
    return render_template("cpns_home.html", stats=stats, topics=topics, display_name=session.get("display_name"),
                           active=_state() is not None and not _state().get("finished"))


@cpns_bp.route("/mulai", methods=["POST"])
def start():
    user_id = session.get("db_user_id")
    if not user_id:
        return redirect(url_for("cpns.home"))
    mode = request.form.get("mode", "skd")
    if mode not in MODES:
        abort(400)
    seen = _seen(user_id)
    title = MODES[mode]["label"]
    if mode == "skd":
        questions = bank.build_section("TWK", seen) + bank.build_section("TIU", seen)
    elif mode == "twk":
        questions = bank.build_section("TWK", seen)
    elif mode == "tiu":
        questions = bank.build_section("TIU", seen)
    else:
        section, sub = request.form.get("topic", "TWK:sejarah").split(":", 1)
        questions = bank.build_topic(section, sub, TOPIC_COUNT, seen)
        title = f"Belajar {section} – {bank.sub_label(sub)}"
    minutes = MODES[mode]["minutes"]
    token = secrets.token_hex(16)
    _STATE[token] = {
        "user_id": user_id, "mode": mode, "title": title, "questions": questions,
        "answers": [None] * len(questions), "ragu": [False] * len(questions),
        "revealed": [False] * len(questions), "times": [0.0] * len(questions),
        "started": time.time(), "deadline": time.time() + minutes * 60 if minutes else None,
        "db_session_id": db.start_session(user_id, category=MODES[mode]["category"], difficulty="campuran"),
        "finished": False, "shown_at": time.time(),
    }
    session["cpns_token"] = token
    return redirect(url_for("cpns.soal", i=0))


@cpns_bp.route("/soal/<int:i>")
def soal(i):
    st = _state()
    if not st:
        return redirect(url_for("cpns.home"))
    if st["finished"]:
        return redirect(url_for("cpns.hasil"))
    if st["deadline"] and _remaining(st) <= 0:
        return redirect(url_for("cpns.selesai_get"))
    i = max(0, min(i, len(st["questions"]) - 1))
    st["shown_at"], st["current"] = time.time(), i
    q = st["questions"][i]
    belajar = st["mode"] == "topik"
    return render_template(
        "cpns_exam.html", st=st, q=q, i=i, total=len(st["questions"]), remaining=_remaining(st),
        belajar=belajar, revealed=belajar and st["revealed"][i], chosen=st["answers"][i],
        correct=bank.is_correct(q, st["answers"][i]), sub_label=bank.sub_label,
    )


@cpns_bp.route("/jawab", methods=["POST"])
def jawab():
    st = _state()
    if not st or st["finished"]:
        return redirect(url_for("cpns.home"))
    i = int(request.form["i"])
    q_count = len(st["questions"])
    if 0 <= i < q_count and not st["revealed"][i]:
        choice = request.form.get("choice")
        if choice not in (None, ""):
            st["answers"][i] = int(choice)
        st["ragu"][i] = request.form.get("ragu") == "1"
        st["times"][i] += round(time.time() - st.get("shown_at", time.time()), 1)
        if st["mode"] == "topik" and st["answers"][i] is not None:
            st["revealed"][i] = True
            return redirect(url_for("cpns.soal", i=i))
    target = request.form.get("goto", "next")
    if target == "timeout" or (st["deadline"] and _remaining(st) <= 0):
        return redirect(url_for("cpns.selesai_get"))
    if target == "finish":
        return redirect(url_for("cpns.konfirmasi"))
    if target == "prev":
        nxt = i - 1
    elif target == "next":
        nxt = i + 1
    else:
        nxt = int(target)
    if nxt >= q_count:
        return redirect(url_for("cpns.konfirmasi"))
    return redirect(url_for("cpns.soal", i=max(0, nxt)))


@cpns_bp.route("/konfirmasi")
def konfirmasi():
    st = _state()
    if not st or st["finished"]:
        return redirect(url_for("cpns.home"))
    kosong = sum(1 for a in st["answers"] if a is None)
    ragu = sum(1 for r in st["ragu"] if r)
    return render_template("cpns_confirm.html", st=st, kosong=kosong, ragu=ragu, remaining=_remaining(st))


@cpns_bp.route("/selesai", methods=["POST"])
def selesai():
    return _finish()


@cpns_bp.route("/selesai", methods=["GET"])
def selesai_get():
    return _finish()


def _finish():
    st = _state()
    if not st:
        return redirect(url_for("cpns.home"))
    if not st["finished"]:
        for q, a, t in zip(st["questions"], st["answers"], st["times"]):
            db.record_answer(
                st["db_session_id"], bank.is_correct(q, a),
                subcategory=f"{q['section'].lower()}_{q['subcategory']}", difficulty=q["difficulty"],
                question_text=q["question"], time_taken_seconds=t,
            )
        db.finish_session(st["db_session_id"])
        st["result"] = bank.grade(st["questions"], st["answers"])
        st["duration"] = int(time.time() - st["started"])
        st["finished"] = True
    return redirect(url_for("cpns.hasil"))


@cpns_bp.route("/hasil")
def hasil():
    st = _state()
    if not st or not st["finished"]:
        return redirect(url_for("cpns.home"))
    res = st["result"]
    per_sub = sorted(
        ({"section": k[0], "label": bank.sub_label(k[1]), **v, "pct": round(v["benar"] / v["total"] * 100) if v["total"] else 0}
         for k, v in res["per_sub"].items()),
        key=lambda r: (r["section"], r["pct"]),
    )
    review = []
    for idx, (q, a) in enumerate(zip(st["questions"], st["answers"])):
        review.append({"n": idx + 1, "q": q, "chosen": a, "ok": bank.is_correct(q, a), "ragu": st["ragu"][idx]})
    sections = [s for s in ("TWK", "TIU") if res[s]["total"]]
    return render_template("cpns_result.html", st=st, res=res, per_sub=per_sub, review=review, sections=sections,
                           sub_label=bank.sub_label)


@cpns_bp.route("/baru", methods=["POST"])
def baru():
    token = session.pop("cpns_token", None)
    _STATE.pop(token, None)
    return redirect(url_for("cpns.home"))


@cpns_bp.route("/gambar/<int:i>/<which>")
def gambar(i, which):
    st = _state()
    if not st or not (0 <= i < len(st["questions"])):
        abort(404)
    data = st["questions"][i].get("prompt_image" if which == "prompt" else "options_image")
    if not data:
        abort(404)
    return Response(data, mimetype="image/png")


@cpns_bp.route("/materi")
def materi():
    return render_template("cpns_materi.html", twk=bank.materi_cards("TWK"), tiu=bank.materi_cards("TIU"))
