"""Entry point tunggal untuk deployment: menjalankan dashboard web (via
waitress, bind ke $PORT) di thread terpisah, dan bot Telegram (polling)
di thread utama. Keduanya berbagi satu file SQLite yang sama karena
berjalan dalam satu proses/container, menghindari masalah data terpisah
jika dashboard & bot di-deploy sebagai service Railway yang berbeda.
"""
import os
import threading

from waitress import serve

from bot.main import main as run_bot
from dashboard.app import app as flask_app
from db import database as db


def _run_dashboard():
    port = int(os.environ.get("PORT", 5000))
    serve(flask_app, host="0.0.0.0", port=port)


def main():
    db.init_db()
    dashboard_thread = threading.Thread(target=_run_dashboard, daemon=True)
    dashboard_thread.start()
    run_bot()


if __name__ == "__main__":
    main()
