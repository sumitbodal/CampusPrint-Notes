# CampusPrint & Notes — Queue-Free Print Drop & Paid Notes Hub

Built for the **Techfest, IIT Bombay × AWS ShipIt Challenge** on the **AWS Free Tier**.

- **Live App (AWS Amplify):** https://staging.dl9ezxb4oh3mq.amplifyapp.com/
- **Serverless API (API Gateway + Lambda):** AWS Python 3.12 + DynamoDB + S3

---

## Problem & Solution

Students face long print shop queues before exams/labs and scattered lecture notes across chat groups. **CampusPrint & Notes** solves both with:

1. **Print Drop (Queue-Free Printing):** Upload a PDF (auto-detects page count), choose a campus print shop, configure B&W/Color, single/double-sided, copies, and spiral binding, and receive a **QR Pickup Token (`CP-XXXX`)** with live status tracking.
2. **Verified Notes & PYQs Hub:** Search/filter semester notes & PYQs by department and Free/Paid, publish notes with a **90% creator / 10% platform** revenue split, and unlock/download PDFs via S3 Presigned URLs.
3. **Shop & Earnings Console:** Live operator queue (`In Queue → Printing Now → Ready for Pickup → Picked Up`) plus SaaS & commission analytics (`₹2` convenience fee, `10%` notes commission, `₹499/mo` shop SaaS).

---

## Tech Stack (100% AWS Free Tier)

- **Frontend:** HTML, Tailwind CSS, Vanilla JavaScript (`frontend/`) hosted on **AWS Amplify** (`amplify.yml`)
- **Backend:** Python 3.12 (`backend/lambda_function.py`, `backend/pricing.py`) running on **AWS Lambda** + **Amazon API Gateway (HTTP API)**
- **Database & Storage:** **Amazon DynamoDB** (`PAY_PER_REQUEST`, single-table `PK`/`SK`) & **Amazon S3** (Presigned URLs + 7-day auto-expiry lifecycle on `print-jobs/`)
- **Local Dev Server:** Pure Python standard library (`backend/local_server.py`) with zero external dependencies

---

## Run Locally

```powershell
python -m venv --without-pip .venv
.\.venv\Scripts\python.exe backend\local_server.py
```

Open `http://localhost:8000` in your browser.

### Run Unit Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s backend -p "test_*.py" -v
```
