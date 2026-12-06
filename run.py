"""Entry point tunggal untuk deployment.

- Website (waitress) selalu jalan, bind ke $PORT.
- Bot Telegram (polling) hanya jalan bila TELEGRAM_BOT_TOKEN diisi.
  Di hosting gratis (Render) token sengaja tidak diisi sehingga yang
  jalan hanya website latihan.
"""
import os
import threading

from dotenv import load_dotenv
from waitress import serve

from dashboard.app import app as flask_app
from db import database as db

load_dotenv()


def _run_dashboard():
    port = int(os.environ.get("PORT", 5000))
    serve(flask_app, host="0.0.0.0", port=port)


def main():
    db.init_db()
    if os.environ.get("TELEGRAM_BOT_TOKEN"):
        from bot.main import main as run_bot

        threading.Thread(target=_run_dashboard, daemon=True).start()
        run_bot()
    else:
        print("TELEGRAM_BOT_TOKEN kosong: hanya website yang dijalankan.")
        _run_dashboard()


if __name__ == "__main__":
    main()
