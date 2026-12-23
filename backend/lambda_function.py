import json
import os
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Key


TABLE_NAME = os.environ.get("TABLE_NAME", "AttendanceRecords")
dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(TABLE_NAME)


def _now_iso():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def _response(status_code, body=None):
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Requested-With",
            "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
        },
        "body": json.dumps(body if body is not None else {}, default=_json_default),
    }


def _json_default(value):
    if isinstance(value, Decimal):
        # Convert Decimals to int/float for JSON serialization
        if value % 1 == 0:
            return int(value)
        return float(value)
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def _parse_body(event):
    body = event.get("body")
    if not body:
        return {}
    if isinstance(body, dict):
        return body
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        return None


def _get_method(event):
    # Supports both HTTP API (v2) and REST API (v1) event shapes
    return (
        event.get("requestContext", {}).get("http", {}).get("method")
        or event.get("httpMethod")
        or ""
    ).upper()


def _get_path(event):
    return (
        event.get("rawPath")
        or event.get("path")
        or ""
    )


def _get_path_params(event):
    return event.get("pathParameters") or {}


def _get_query_params(event):
    return event.get("queryStringParameters") or {}


def _normalize_record(data, existing=None, record_id=None):
    existing = existing or {}
    now = _now_iso()

    # Accept both className and class from clients
    class_name = data.get("className", data.get("class", existing.get("className", "")))

    record = {
        "id": record_id or data.get("id") or existing.get("id") or str(uuid.uuid4()),
        "studentName": str(data.get("studentName", existing.get("studentName", ""))).strip(),
        "studentId": str(data.get("studentId", existing.get("studentId", ""))).strip(),
        "className": str(class_name).strip(),
        "date": str(data.get("date", existing.get("date", ""))).strip(),
        "status": "Absent" if str(data.get("status", existing.get("status", "Present"))).strip().lower() == "absent" else "Present",
        "checkIn": str(data.get("checkIn", data.get("time", existing.get("checkIn", "")))).strip(),
        "notes": str(data.get("notes", existing.get("notes", ""))).strip(),
        "createdAt": existing.get("createdAt") or data.get("createdAt") or now,
        "updatedAt": now,
    }
    return record


def _validate_record(record):
    errors = []
    if not record["studentName"]:
        errors.append("studentName is required")
    if not record["studentId"]:
        errors.append("studentId is required")
    if not record["className"]:
        errors.append("className is required")
    if not record["date"]:
        errors.append("date is required")
    if record["status"] not in ("Present", "Absent"):
        errors.append("status must be Present or Absent")
    return errors


def _get_record(record_id):
    result = table.get_item(Key={"id": record_id})
    return result.get("Item")


def list_records():
    items = []
    scan_kwargs = {}
    # Paginate through all items
    while True:
        result = table.scan(**scan_kwargs)
        items.extend(result.get("Items", []))
        last_key = result.get("LastEvaluatedKey")
        if not last_key:
            break
        scan_kwargs["ExclusiveStartKey"] = last_key

    # Sort by date desc, then createdAt desc
    items.sort(key=lambda x: (x.get("date", ""), x.get("checkIn", ""), x.get("createdAt", "")), reverse=True)
    return _response(200, {"items": items, "count": len(items)})


def create_record(event):
    data = _parse_body(event)
    if data is None:
        return _response(400, {"message": "Invalid JSON body"})

    record = _normalize_record(data)
    errors = _validate_record(record)
    if errors:
        return _response(400, {"message": "Validation failed", "errors": errors})

    table.put_item(Item=record)
    return _response(201, {"message": "Attendance record created", "item": record})


def update_record(event, record_id=None):
    data = _parse_body(event)
    if data is None:
        return _response(400, {"message": "Invalid JSON body"})

    record_id = record_id or data.get("id")
    if not record_id:
        return _response(400, {"message": "Record id is required for update"})

    existing = _get_record(record_id)
    if not existing:
        return _response(404, {"message": "Record not found"})

    record = _normalize_record(data, existing=existing, record_id=record_id)
    errors = _validate_record(record)
    if errors:
        return _response(400, {"message": "Validation failed", "errors": errors})

    table.put_item(Item=record)
    return _response(200, {"message": "Attendance record updated", "item": record})


def delete_record(record_id):
    if not record_id:
        return _response(400, {"message": "Record id is required for delete"})

    existing = _get_record(record_id)
    if not existing:
        return _response(404, {"message": "Record not found"})

    table.delete_item(Key={"id": record_id})
    return _response(200, {"message": "Attendance record deleted", "id": record_id})


def lambda_handler(event, context):
    try:
        method = _get_method(event)
        path = _get_path(event).rstrip("/") or "/"
        path_params = _get_path_params(event)
        query_params = _get_query_params(event)

        # CORS preflight
        if method == "OPTIONS":
            return _response(200, {"message": "ok"})

        # Extract id from path parameters or query or trailing path segment
        record_id = path_params.get("id") or query_params.get("id")
        if not record_id:
            # Support /attendance/{id} style paths when not using path params mapping
            parts = [p for p in path.split("/") if p]
            # e.g. ["attendance", "<id>"] or ["prod", "attendance", "<id>"]
            if len(parts) >= 2 and parts[-2] == "attendance":
                record_id = parts[-1]
            elif len(parts) >= 3 and parts[-3] == "attendance":
                # unlikely, but safe
                record_id = parts[-2]

        # Route
        if method == "GET" and path.endswith("/attendance"):
            return list_records()

        if method == "GET" and record_id:
            item = _get_record(record_id)
            if not item:
                return _response(404, {"message": "Record not found"})
            return _response(200, {"item": item})

        if method == "POST" and path.endswith("/attendance"):
            return create_record(event)

        if method == "PUT":
            return update_record(event, record_id=record_id)

        if method == "DELETE":
            return delete_record(record_id)

        return _response(404, {"message": f"Route not found: {method} {path}"})

    except Exception as e:
        # Log the error for CloudWatch; return safe message to client
        print(f"ERROR: {str(e)}")
        return _response(500, {"message": "Internal server error", "error": str(e)})
