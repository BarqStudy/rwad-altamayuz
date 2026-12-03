"""School website and private local storage for visit requests."""

import argparse
import json
import os
import re
import sqlite3
from contextlib import closing
from datetime import date, datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
DATABASE = Path(os.environ.get("VISITS_DB", ROOT / "data" / "visits.sqlite3"))
RIYADH = ZoneInfo("Asia/Riyadh")
DEPARTMENTS = {
    "early": "الحضانة ورياض الأطفال",
    "primary": "المرحلة الابتدائية",
    "special": "التربية الخاصة",
    "general": "جولة عامة",
}


def initialize_database():
    DATABASE.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd = os.open(DATABASE, os.O_CREAT | os.O_WRONLY, 0o600)
    os.close(fd)
    with closing(sqlite3.connect(DATABASE)) as db, db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS visits (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                department TEXT NOT NULL,
                date TEXT NOT NULL,
                created TEXT NOT NULL
            )
        """)


class SchoolHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "public"), **kwargs)

    def reply(self, status, message):
        body = json.dumps({"message": message}, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def list_directory(self, path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    def do_POST(self):
        if urlsplit(self.path).path != "/api/visits":
            return self.reply(404, "المسار غير متاح.")
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                return self.reply(413, "حجم الطلب غير صالح.")
            if self.headers.get_content_type() != "application/x-www-form-urlencoded":
                return self.reply(415, "صيغة الطلب غير مدعومة.")
            fields = parse_qs(self.rfile.read(size).decode(), max_num_fields=8)
            name = fields.get("name", [""])[0].strip()
            phone = fields.get("phone", [""])[0].translate(
                str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
            )
            phone = re.sub(r"[ ()-]", "", phone)
            department = fields.get("department", [""])[0]
            visit_date = date.fromisoformat(fields.get("date", [""])[0])
        except (ValueError, UnicodeError):
            return self.reply(400, "راجع الحقول وأدخل تاريخًا صالحًا.")
        now = datetime.now(RIYADH)
        if not 2 <= len(name) <= 100 or not re.fullmatch(r"\+?[0-9]{8,15}", phone):
            return self.reply(400, "أدخل اسم ولي الأمر ورقم جوال صالحًا.")
        if department not in DEPARTMENTS or visit_date < now.date():
            return self.reply(400, "اختر القسم وتاريخًا صالحًا للزيارة.")
        try:
            with closing(sqlite3.connect(DATABASE)) as db, db:
                db.execute(
                    "INSERT INTO visits (name, phone, department, date, created) VALUES (?, ?, ?, ?, ?)",
                    (name, phone, department, visit_date.isoformat(), now.isoformat()),
                )
        except sqlite3.Error:
            return self.reply(503, "تعذّر حفظ الطلب الآن. يرجى المحاولة لاحقًا.")
        self.reply(201, "تم حفظ طلب الزيارة للمراجعة. الموعد بانتظار تأكيد المدرسة.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--list-visits", action="store_true", help="Read requests from the private database")
    args = parser.parse_args()
    initialize_database()
    if args.list_visits:
        with closing(sqlite3.connect(DATABASE)) as db:
            db.row_factory = sqlite3.Row
            rows = db.execute("SELECT * FROM visits ORDER BY id DESC")
            print(json.dumps([dict(row) for row in rows], ensure_ascii=False, indent=2))
        return
    with ThreadingHTTPServer((args.host, args.port), SchoolHandler) as server:
        print(f"School website: http://{args.host}:{args.port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
