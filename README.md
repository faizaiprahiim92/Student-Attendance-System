# Attendly — Student Attendance Management System

A premium, modern, cloud-ready **Student Attendance Management System** built with a clean SaaS dashboard UI and an AWS serverless backend.

The project includes:
- A beautiful, responsive frontend (HTML/CSS/Vanilla JS)
- An AWS Lambda (Python 3.13) backend
- Amazon API Gateway integration
- Amazon DynamoDB for cloud storage

---

## ✨ Features

### Dashboard (Frontend)
- Premium sidebar + top navigation layout
- Personalized welcome section
- 4 live statistic cards:
  - Total Students
  - Present Today
  - Absent Today
  - Attendance Percentage
- Attendance analytics chart (weekly/monthly view)
- Today’s breakdown donut summary
- Recent attendance records table
- Students directory view (auto-built from attendance records)

### Attendance Management
- Add attendance records
- Edit existing records
- Delete records (with confirmation)
- Mark student as **Present** or **Absent**
- Search records
- Filter by status, class, and date
- Live form preview
- Success/error toast notifications

### Cloud-Ready Architecture
- Frontend and backend are fully separated
- Frontend can run in:
  - **Demo mode** (localStorage) by default
  - **AWS mode** when API Gateway URL is configured
- Lambda handles CRUD operations in DynamoDB

---

## 🧱 Tech Stack

### Frontend
- HTML5
- CSS3 (custom styling, responsive layout, animations)
- Vanilla JavaScript

### Backend (AWS)
- AWS Lambda (Python 3.13)
- Amazon API Gateway (HTTP API or REST API)
- Amazon DynamoDB

> No PHP, no MySQL, no XAMPP.

---

## 📁 Project Structure

```text
student-attendance/
├── frontend/
│   ├── index.html      # Main UI (dashboard, pages, modals)
│   ├── styles.css      # Premium responsive styling
│   └── app.js          # App logic, filters, CRUD, AWS API integration
├── backend/
│   └── lambda_function.py  # AWS Lambda function (CRUD for DynamoDB)
└── README.md
```

---

## 🚀 Run the Frontend Locally

You can run the frontend without AWS (demo mode).

### Option 1: Open directly
1. Open the `frontend` folder
2. Double-click `index.html`

### Option 2: Use a local static server (recommended)
From the project root:

```bash
# Python
cd frontend
python -m http.server 5500
```

Then open:
`http://localhost:5500`

The app will start with realistic demo data and save changes in your browser (`localStorage`) until you connect AWS.

---

## ☁️ AWS Deployment Instructions

## 1) Create the DynamoDB Table

1. Go to **AWS Console → DynamoDB → Tables → Create table**
2. Configure:
   - **Table name:** `AttendanceRecords` (or your preferred name)
   - **Partition key:** `id` (String)
3. Leave other settings as default (On-demand capacity is fine)
4. Click **Create table**

---

## 2) Create the Lambda Function (Python 3.13)

1. Go to **AWS Console → Lambda → Create function**
2. Choose:
   - **Author from scratch**
   - **Function name:** `attendance-api`
   - **Runtime:** `Python 3.13`
3. Create the function
4. Open `backend/lambda_function.py` from this project and paste its contents into the Lambda code editor (`lambda_function.py`)
5. Click **Deploy**

### Set Lambda environment variable
1. In Lambda, go to **Configuration → Environment variables**
2. Add:
   - `TABLE_NAME` = `AttendanceRecords` (or your table name)

### Set Lambda permissions (IAM)
Your Lambda execution role needs DynamoDB permissions for the table.

1. Go to **Configuration → Permissions → Execution role**
2. Open the role in IAM
3. Add an inline policy (or attach a policy) with these actions on your table:
   - `dynamodb:Scan`
   - `dynamodb:GetItem`
   - `dynamodb:PutItem`
   - `dynamodb:DeleteItem`

Example IAM policy (replace region/account/table name):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AttendanceTableAccess",
      "Effect": "Allow",
      "Action": [
        "dynamodb:Scan",
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:DeleteItem"
      ],
      "Resource": "arn:aws:dynamodb:YOUR_REGION:YOUR_ACCOUNT_ID:table/AttendanceRecords"
    }
  ]
}
```

---

## 3) Create API Gateway

You can use **HTTP API** (recommended, simpler) or **REST API**. The Lambda supports both.

### Option A: HTTP API (Recommended)

1. Go to **API Gateway → Create API → HTTP API**
2. Add integration:
   - **Integration type:** Lambda
   - Select your `attendance-api` function
3. Create routes:
   - `GET /attendance`
   - `POST /attendance`
   - `PUT /attendance`
   - `DELETE /attendance`
   - `GET /attendance/{id}` (optional)
   - `PUT /attendance/{id}` (optional)
   - `DELETE /attendance/{id}` (optional)
   - `OPTIONS /attendance` (optional if CORS is configured in API Gateway)
4. Configure CORS:
   - Allowed origins: `*` (or your frontend domain)
   - Allowed methods: `GET,POST,PUT,DELETE,OPTIONS`
   - Allowed headers: `Content-Type,Authorization,X-Requested-With`
5. Deploy to a stage (e.g., `prod`)
6. Copy your API invoke URL, e.g.:
   `https://abc123.execute-api.us-east-1.amazonaws.com/prod`

### Option B: REST API

1. Go to **API Gateway → Create API → REST API**
2. Create a resource: `/attendance`
3. Add methods: `GET`, `POST`, `PUT`, `DELETE`
4. (Optional) Add child resource `/attendance/{id}` with `GET`, `PUT`, `DELETE`
5. Enable **Lambda Proxy Integration** for each method
6. Enable CORS on the resource(s)
7. Deploy API to a stage (e.g., `prod`)
8. Copy the invoke URL

---

## 4) Connect the Frontend to AWS

1. Open the frontend app
2. Click the **Settings** (gear) icon in the sidebar (or Profile → Settings)
3. Paste your API Gateway base URL (example):
   `https://abc123.execute-api.us-east-1.amazonaws.com/prod`
4. Click **Save Settings**

The app will automatically call:
- `GET    {BASE_URL}/attendance`
- `POST   {BASE_URL}/attendance`
- `PUT    {BASE_URL}/attendance/{id}` (with fallback)
- `DELETE {BASE_URL}/attendance/{id}` (with fallback)

If the API is unreachable, the app safely falls back to local demo data and shows a notification.

---

## 🔌 API Contract (Expected)

### Attendance Record JSON
```json
{
  "id": "uuid-or-string",
  "studentName": "Emma Johnson",
  "studentId": "STU-1001",
  "className": "Grade 10 - A",
  "date": "2026-12-06",
  "status": "Present",
  "checkIn": "08:42",
  "notes": "On time",
  "createdAt": "2026-12-06T08:42:00Z",
  "updatedAt": "2026-12-06T08:42:00Z"
}
```

### Endpoints
- `GET /attendance` → returns `{ "items": [ ... ], "count": n }` (or an array)
- `POST /attendance` → creates a record
- `PUT /attendance/{id}` or `PUT /attendance` → updates a record
- `DELETE /attendance/{id}` or `DELETE /attendance?id=...` → deletes a record

The Lambda in `backend/lambda_function.py` already implements this contract.

---

## 🧪 Quick Test (After Deployment)

1. Open your API URL in browser:
   `https://YOUR_API_URL/prod/attendance`
   You should get JSON (empty list at first).
2. Open the frontend and add a record.
3. Refresh DynamoDB table items to confirm the record is saved.
4. Reload the frontend and confirm records load from AWS.

---

## 🔒 CORS Notes (Important)

If the frontend shows an API/CORS error:
- Make sure API Gateway CORS allows your frontend origin (or `*` for testing)
- Make sure `OPTIONS` is handled (API Gateway or Lambda)
- The provided Lambda returns CORS headers for all responses

---

## 🎨 Customization

- **Change demo data:** `frontend/app.js` → `buildDemoData()`
- **Change classes list:** `frontend/app.js` → `CLASSES` array (and the `<select>` in `index.html`)
- **Change API base URL hardcode (optional):** `frontend/app.js` → `API_BASE_DEFAULT`
- **Change table name:** Lambda env var `TABLE_NAME`

---

## 📌 Notes

- This project uses **localStorage** for demo mode persistence.
- In AWS mode, records are stored in **DynamoDB** via **Lambda**.
- The UI is designed to be responsive and presentation-ready for demos or submissions.

---

## License

This project is provided for educational and project use. Customize freely for your institution or portfolio.
