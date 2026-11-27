"""Pure Python standard-library dev server for CampusPrint & Notes.

Run with:
    python backend/local_server.py
Serves the frontend at http://localhost:8000 and exposes the same REST API
as the AWS Lambda function (backed by backend/local_data.json).
"""

import json
import mimetypes
import os
import random
import re
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from pricing import calculate_print_price

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
DATA_FILE = Path(__file__).resolve().parent / "local_data.json"
UPLOADS_DIR = Path(__file__).resolve().parent / "local_uploads"

SEED_DATA = {
    "jobs": [
        {
            "id": "job_seed_1",
            "token": "CP-4812",
            "campus": "IIT Bombay",
            "shopId": "iitb-central-lib",
            "shopName": "Central Library Print Hub",
            "studentName": "Aarav Sharma",
            "fileName": "CS213_Data_Structures_Lab_Report.pdf",
            "pages": 14,
            "copies": 1,
            "colorMode": "bw",
            "doubleSided": True,
            "binding": False,
            "totalAmount": 16.0,
            "platformFee": 2.0,
            "status": "ready",
            "createdAt": "2026-11-25T14:20:00Z",
            "updatedAt": "2026-11-25T14:35:00Z",
        },
        {
            "id": "job_seed_2",
            "token": "CP-7305",
            "campus": "IIT Bombay",
            "shopId": "iitb-hostel-4",
            "shopName": "Hostel 4 & 5 Stationery Express",
            "studentName": "Riya Verma",
            "fileName": "EE301_Signals_Assignment_3.pdf",
            "pages": 8,
            "copies": 2,
            "colorMode": "color",
            "doubleSided": False,
            "binding": True,
            "totalAmount": 148.0,
            "platformFee": 2.0,
            "status": "printing",
            "createdAt": "2026-11-25T14:40:00Z",
            "updatedAt": "2026-11-25T14:45:00Z",
        },
    ],
    "notes": [
        {
            "id": "note_seed_1",
            "title": "Data Structures & Algorithms — Complete Midsem + Endsem Pack",
            "courseCode": "CS213",
            "department": "Computer Science",
            "semester": "Sem 3",
            "campus": "IIT Bombay",
            "authorName": "Ananya Kulkarni (9.6 CPI)",
            "description": "Handwritten + LaTeX notes covering Trees, Graphs, DP, Amortized Analysis, and 5 years of solved PYQs.",
            "pages": 64,
            "price": 49,
            "downloads": 142,
            "rating": 4.9,
            "fileName": "CS213_DSA_Complete_Pack.pdf",
            "createdAt": "2026-11-20T10:00:00Z",
        },
        {
            "id": "note_seed_2",
            "title": "Engineering Mathematics II — Solved PYQs & Formula Cheat Sheet",
            "courseCode": "MA106",
            "department": "Mathematics",
            "semester": "Sem 2",
            "campus": "IIT Bombay",
            "authorName": "Rohan Deshmukh",
            "description": "One-night revision cheat sheet for Linear Algebra & Differential Equations with solved tutorial sheets.",
            "pages": 28,
            "price": 0,
            "downloads": 318,
            "rating": 4.8,
            "fileName": "MA106_Formula_CheatSheet.pdf",
            "createdAt": "2026-11-18T10:00:00Z",
        },
        {
            "id": "note_seed_3",
            "title": "Operating Systems & Kernel Labs — Exam Ready Guide",
            "courseCode": "CS347",
            "department": "Computer Science",
            "semester": "Sem 5",
            "campus": "IIT Bombay",
            "authorName": "Kabir Mehta",
            "description": "Scheduling, deadlocks, virtual memory page tables, xv6 lab walkthroughs, and viva questions.",
            "pages": 52,
            "price": 79,
            "downloads": 87,
            "rating": 4.9,
            "fileName": "CS347_OS_Exam_Guide.pdf",
            "createdAt": "2026-11-22T10:00:00Z",
        },
        {
            "id": "note_seed_4",
            "title": "Analog Circuits & Op-Amp Design Problem Bank",
            "courseCode": "EE204",
            "department": "Electrical",
            "semester": "Sem 4",
            "campus": "NIT Trichy",
            "authorName": "Sneha Nair",
            "description": "BJT/MOSFET small-signal shortcuts, Bode plots, and solved past quiz papers.",
            "pages": 41,
            "price": 39,
            "downloads": 64,
            "rating": 4.7,
            "fileName": "EE204_Analog_Design.pdf",
            "createdAt": "2026-11-19T10:00:00Z",
        },
    ],
}


def load_store() -> dict:
    if not DATA_FILE.exists():
        DATA_FILE.write_text(json.dumps(SEED_DATA, indent=2), encoding="utf-8")
        return json.loads(json.dumps(SEED_DATA))
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


def save_store(store: dict) -> None:
    DATA_FILE.write_text(json.dumps(store, indent=2), encoding="utf-8")


class CampusPrintHandler(BaseHTTPRequestHandler):
    def send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type,Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,OPTIONS")

    def send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw else {}

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_cors_headers()
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path.rstrip("/") or "/"

        if path == "/health":
            return self.send_json(
                200,
                {
                    "ok": True,
                    "service": "campusprint-notes-python-api",
                    "runtime": "local-python-server",
                    "region": "localhost",
                },
            )

        if path == "/jobs":
            store = load_store()
            return self.send_json(200, {"jobs": store["jobs"]})

        if path == "/notes":
            store = load_store()
            return self.send_json(200, {"notes": store["notes"]})

        if path.startswith("/uploads/"):
            rel = path.replace("/uploads/", "", 1)
            target = (UPLOADS_DIR / rel).resolve()
            if not str(target).startswith(str(UPLOADS_DIR.resolve())) or not target.exists():
                return self.send_json(404, {"error": "File not found"})
            data = target.read_bytes()
            self.send_response(200)
            self.send_cors_headers()
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Content-Disposition", f'attachment; filename="{target.name}"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        # Serve static frontend files
        rel_path = "index.html" if path == "/" else path.lstrip("/")
        file_path = (FRONTEND_DIR / rel_path).resolve()
        if not str(file_path).startswith(str(FRONTEND_DIR.resolve())) or not file_path.is_file():
            file_path = FRONTEND_DIR / "index.html"

        mime, _ = mimetypes.guess_type(str(file_path))
        content = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_PUT(self):
        path = urlparse(self.path).path
        if path.startswith("/uploads/"):
            rel = path.replace("/uploads/", "", 1)
            target = (UPLOADS_DIR / rel).resolve()
            if not str(target).startswith(str(UPLOADS_DIR.resolve())):
                return self.send_json(400, {"error": "Invalid path"})
            target.parent.mkdir(parents=True, exist_ok=True)
            length = int(self.headers.get("Content-Length", 0))
            target.write_bytes(self.rfile.read(length))
            return self.send_json(200, {"ok": True})
        return self.send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = urlparse(self.path).path.rstrip("/") or "/"
        data = self.read_json()

        if path == "/presign":
            filename = re.sub(r"[^a-zA-Z0-9._-]", "_", str(data.get("filename", "doc.pdf")))
            folder = "notes" if data.get("folder") == "notes" else "print-jobs"
            key = f"{folder}/{uuid.uuid4().hex[:8]}-{filename}"
            host = self.headers.get("Host", "localhost:8000")
            return self.send_json(
                200, {"key": key, "uploadUrl": f"http://{host}/uploads/{key}"}
            )

        if path == "/jobs":
            store = load_store()
            now = datetime.now(timezone.utc).isoformat()
            pages = max(1, int(data.get("pages", 1)))
            copies = max(1, int(data.get("copies", 1)))
            color_mode = "color" if data.get("colorMode") == "color" else "bw"
            double_sided = bool(data.get("doubleSided", True))
            binding = bool(data.get("binding", False))
            price = calculate_print_price(pages, copies, color_mode, double_sided, binding)

            job = {
                "id": f"job_{uuid.uuid4().hex[:8]}",
                "token": f"CP-{random.randint(1000, 9999)}",
                "campus": data.get("campus", "IIT Bombay"),
                "shopId": data.get("shopId", "iitb-central-lib"),
                "shopName": data.get("shopName", "Central Library Print Hub"),
                "studentName": data.get("studentName") or "Campus Student",
                "fileName": data.get("fileName") or "document.pdf",
                "s3Key": data.get("s3Key"),
                "pages": pages,
                "copies": copies,
                "colorMode": color_mode,
                "doubleSided": double_sided,
                "binding": binding,
                "totalAmount": price["totalAmount"],
                "platformFee": price["platformFee"],
                "status": "queued",
                "createdAt": now,
                "updatedAt": now,
            }
            store["jobs"].insert(0, job)
            save_store(store)
            return self.send_json(201, {"job": job})

        if path == "/notes":
            store = load_store()
            now = datetime.now(timezone.utc).isoformat()
            note = {
                "id": f"note_{uuid.uuid4().hex[:8]}",
                "title": data.get("title") or "Untitled Notes",
                "courseCode": str(data.get("courseCode") or "CS101").upper(),
                "department": data.get("department") or "Computer Science",
                "semester": data.get("semester") or "Sem 4",
                "campus": data.get("campus") or "IIT Bombay",
                "authorName": data.get("authorName") or "Campus Contributor",
                "description": data.get("description") or "",
                "pages": max(1, int(data.get("pages", 12))),
                "price": max(0.0, float(data.get("price", 0))),
                "downloads": 0,
                "rating": 5.0,
                "fileName": data.get("fileName") or "notes.pdf",
                "s3Key": data.get("s3Key"),
                "createdAt": now,
            }
            store["notes"].insert(0, note)
            save_store(store)
            return self.send_json(201, {"note": note})

        purchase_match = re.match(r"^/notes/([^/]+)/purchase$", path)
        if purchase_match:
            note_id = purchase_match.group(1)
            store = load_store()
            for note in store["notes"]:
                if note["id"] == note_id:
                    note["downloads"] = int(note.get("downloads", 0)) + 1
                    save_store(store)
                    download_url = None
                    if note.get("s3Key"):
                        host = self.headers.get("Host", "localhost:8000")
                        download_url = f"http://{host}/uploads/{note['s3Key']}"
                    return self.send_json(
                        200, {"note": note, "downloadUrl": download_url}
                    )
            return self.send_json(404, {"error": "Note not found"})

        return self.send_json(404, {"error": "Route not found"})

    def do_PATCH(self):
        path = urlparse(self.path).path.rstrip("/") or "/"
        job_match = re.match(r"^/jobs/([^/]+)$", path)
        if job_match:
            job_id = job_match.group(1)
            data = self.read_json()
            status = data.get("status")
            if status not in {"queued", "printing", "ready", "picked_up"}:
                return self.send_json(400, {"error": "Invalid status"})
            store = load_store()
            for job in store["jobs"]:
                if job["id"] == job_id:
                    job["status"] = status
                    job["updatedAt"] = datetime.now(timezone.utc).isoformat()
                    save_store(store)
                    return self.send_json(200, {"job": job})
            return self.send_json(404, {"error": "Job not found"})
        return self.send_json(404, {"error": "Route not found"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), CampusPrintHandler)
    print(f"CampusPrint & Notes Python server running at http://localhost:{port}")
    server.serve_forever()
