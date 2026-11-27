"""AWS Lambda handler for CampusPrint & Notes (Python 3.12 + boto3)."""

import json
import os
import random
import re
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Key

from pricing import calculate_print_price

dynamodb = boto3.resource("dynamodb")
s3 = boto3.client("s3")

TABLE_NAME = os.environ.get("TABLE_NAME", "").strip()
BUCKET_NAME = os.environ.get("BUCKET_NAME", "").strip()

CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
}


class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return int(obj) if obj % 1 == 0 else float(obj)
        return super().default(obj)


def respond(status_code: int, body: dict) -> dict:
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body, cls=DecimalEncoder),
    }


def parse_body(event: dict) -> dict:
    raw = event.get("body")
    if not raw:
        return {}
    if isinstance(raw, dict):
        return raw
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {}


def to_decimal(value: float) -> Decimal:
    return Decimal(str(round(float(value), 2)))


def lambda_handler(event, context):
    method = (
        event.get("requestContext", {}).get("http", {}).get("method")
        or event.get("httpMethod")
        or "GET"
    )
    raw_path = event.get("rawPath") or event.get("path") or "/"
    path = raw_path.rstrip("/") or "/"

    if method == "OPTIONS":
        return respond(200, {"ok": True})

    table = dynamodb.Table(TABLE_NAME) if TABLE_NAME else None

    try:
        if method == "GET" and path == "/health":
            return respond(
                200,
                {
                    "ok": True,
                    "service": "campusprint-notes-python-api",
                    "runtime": "python-lambda",
                    "region": os.environ.get("AWS_REGION", "unknown"),
                },
            )

        if method == "POST" and path == "/presign":
            data = parse_body(event)
            filename = re.sub(
                r"[^a-zA-Z0-9._-]", "_", str(data.get("filename", "document.pdf"))
            )
            content_type = data.get("contentType", "application/pdf")
            folder = "notes" if data.get("folder") == "notes" else "print-jobs"
            key = f"{folder}/{int(datetime.now(timezone.utc).timestamp())}-{uuid.uuid4().hex[:8]}-{filename}"

            upload_url = s3.generate_presigned_url(
                "put_object",
                Params={
                    "Bucket": BUCKET_NAME,
                    "Key": key,
                    "ContentType": content_type,
                },
                ExpiresIn=300,
            )
            return respond(200, {"key": key, "uploadUrl": upload_url})

        if method == "GET" and path == "/jobs":
            res = table.query(
                KeyConditionExpression=Key("PK").eq("JOB"),
                ScanIndexForward=False,
                Limit=100,
            )
            return respond(200, {"jobs": res.get("Items", [])})

        if method == "POST" and path == "/jobs":
            data = parse_body(event)
            now = datetime.now(timezone.utc).isoformat()
            job_id = f"job_{int(datetime.now(timezone.utc).timestamp())}_{uuid.uuid4().hex[:6]}"
            pages = max(1, int(data.get("pages", 1)))
            copies = max(1, int(data.get("copies", 1)))
            color_mode = "color" if data.get("colorMode") == "color" else "bw"
            double_sided = bool(data.get("doubleSided", True))
            binding = bool(data.get("binding", False))

            price = calculate_print_price(
                pages=pages,
                copies=copies,
                color_mode=color_mode,
                double_sided=double_sided,
                binding=binding,
            )

            item = {
                "PK": "JOB",
                "SK": f"{now}#{job_id}",
                "id": job_id,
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
                "totalAmount": to_decimal(price["totalAmount"]),
                "platformFee": to_decimal(price["platformFee"]),
                "status": "queued",
                "createdAt": now,
                "updatedAt": now,
            }
            table.put_item(Item=item)
            return respond(201, {"job": item})

        job_match = re.match(r"^/jobs/([^/]+)$", path)
        if method == "PATCH" and job_match:
            job_id = job_match.group(1)
            data = parse_body(event)
            sk = data.get("sk")
            status = data.get("status")
            if not sk or status not in {"queued", "printing", "ready", "picked_up"}:
                return respond(400, {"error": "Valid sk and status are required"})

            res = table.update_item(
                Key={"PK": "JOB", "SK": sk},
                ConditionExpression="id = :id",
                UpdateExpression="SET #s = :status, updatedAt = :now",
                ExpressionAttributeNames={"#s": "status"},
                ExpressionAttributeValues={
                    ":id": job_id,
                    ":status": status,
                    ":now": datetime.now(timezone.utc).isoformat(),
                },
                ReturnValues="ALL_NEW",
            )
            return respond(200, {"job": res["Attributes"]})

        if method == "GET" and path == "/notes":
            res = table.query(
                KeyConditionExpression=Key("PK").eq("NOTE"),
                ScanIndexForward=False,
                Limit=100,
            )
            return respond(200, {"notes": res.get("Items", [])})

        if method == "POST" and path == "/notes":
            data = parse_body(event)
            now = datetime.now(timezone.utc).isoformat()
            note_id = f"note_{int(datetime.now(timezone.utc).timestamp())}_{uuid.uuid4().hex[:6]}"
            item = {
                "PK": "NOTE",
                "SK": f"{now}#{note_id}",
                "id": note_id,
                "title": data.get("title") or "Untitled Notes",
                "courseCode": str(data.get("courseCode") or "CS101").upper(),
                "department": data.get("department") or "Computer Science",
                "semester": data.get("semester") or "Sem 3",
                "campus": data.get("campus") or "IIT Bombay",
                "authorName": data.get("authorName") or "Campus Contributor",
                "description": data.get("description") or "",
                "pages": max(1, int(data.get("pages", 12))),
                "price": to_decimal(max(0.0, float(data.get("price", 0)))),
                "downloads": 0,
                "rating": to_decimal(5.0),
                "fileName": data.get("fileName") or "notes.pdf",
                "s3Key": data.get("s3Key"),
                "createdAt": now,
            }
            table.put_item(Item=item)
            return respond(201, {"note": item})

        purchase_match = re.match(r"^/notes/([^/]+)/purchase$", path)
        if method == "POST" and purchase_match:
            note_id = purchase_match.group(1)
            data = parse_body(event)
            sk = data.get("sk")
            if not sk:
                return respond(400, {"error": "Missing sk"})

            existing = table.get_item(Key={"PK": "NOTE", "SK": sk}).get("Item")
            if not existing or existing.get("id") != note_id:
                return respond(404, {"error": "Note not found"})

            updated = table.update_item(
                Key={"PK": "NOTE", "SK": sk},
                UpdateExpression="ADD downloads :inc",
                ExpressionAttributeValues={":inc": 1},
                ReturnValues="ALL_NEW",
            )["Attributes"]

            download_url = None
            if updated.get("s3Key") and BUCKET_NAME:
                download_url = s3.generate_presigned_url(
                    "get_object",
                    Params={"Bucket": BUCKET_NAME, "Key": updated["s3Key"]},
                    ExpiresIn=300,
                )

            return respond(200, {"note": updated, "downloadUrl": download_url})

        return respond(404, {"error": f"Route not found: {method} {path}"})
    except Exception as exc:
        print(f"Lambda error: {exc}")
        return respond(500, {"error": str(exc)})
