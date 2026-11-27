# CampusPrint & Notes — Python + AWS Amplify Deployment Guide

Built with **zero TypeScript** — pure **HTML / CSS / Vanilla JavaScript** on **AWS Amplify** and **Python 3.12 (`boto3`)** on **AWS Lambda**.

---

## Project Structure

- `frontend/` — Static HTML/CSS/JS app (`index.html`, `styles.css`, `app.js`)
- `backend/lambda_function.py` — Python 3.12 AWS Lambda API handler (DynamoDB + S3)
- `backend/pricing.py` — Print & 90/10 note revenue split logic
- `backend/local_server.py` — Pure Python local server (`python backend/local_server.py`)
- `backend/template.yaml` — AWS SAM / CloudFormation template (`Runtime: python3.12`)
- `amplify.yml` — AWS Amplify Hosting config (publishes `frontend/`)

---

## 1. Run Locally with Python (Zero Installs Needed)

```bash
python backend/local_server.py
```
Then open `http://localhost:8000` in your browser.

---

## 2. Deploy Frontend to AWS Amplify

### Option A: Drag & Drop (`campusprint-amplify.zip`)
1. Open **AWS Console → AWS Amplify → Create new app → Deploy without Git**.
2. Upload `campusprint-amplify.zip` and click **Save and deploy**.
3. You immediately get a live `https://main.<id>.amplifyapp.com` URL!

### Option B: Push to GitHub
1. Push this folder to GitHub.
2. In **AWS Amplify**, connect your repository — `amplify.yml` automatically publishes `frontend/`.

---

## 3. Connect Python AWS Lambda + DynamoDB + S3 (Optional Live Backend)

1. Deploy `backend/template.yaml` using AWS SAM (`sam build && sam deploy --guided`) or create a Python 3.12 Lambda function using `backend/lambda_function.py` + `backend/pricing.py`.
2. Copy your API Gateway `ApiEndpoint` URL.
3. Click the **Browser Sandbox** button in the top-right corner of your live Amplify site, paste the URL, click **Test /health**, and save.
