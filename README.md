
# TalentForge AI 🚀

### AI-Powered Recruitment and Career Intelligence Platform

TalentForge AI is a recruitment platform designed to connect job seekers and recruiters through job discovery, application tracking, recruiter analytics, and AI-powered resume matching.

🌐 **Live Website:** https://abhinashgochhayat.github.io/TalentForgeAI/

🔗 **Backend API:** https://talentforgeai-production.up.railway.app

---

## ✨ Features

### 👨‍💻 For Job Seekers
- Create an account and securely log in.
- Browse and explore available jobs.
- Apply for jobs with a cover letter.
- Track application status.
- Upload PDF and DOCX resumes.
- Match resume skills against job requirements.
- View resume matching percentage and missing skills.

### 🏢 For Recruiters
- Register as a recruiter.
- Create and manage job postings.
- View applicants for posted jobs.
- Update application statuses.
- View recruitment analytics.
- Track total jobs and applicants.

### 🔐 Authentication
- JWT-based authentication.
- Password hashing using Argon2.
- Role-based access for job seekers and recruiters.
- Protected API endpoints.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Frontend Build Tool | Vite |
| Backend | Python, FastAPI |
| Database | TiDB Cloud (MySQL compatible) |
| ORM | SQLAlchemy |
| Database Driver | PyMySQL |
| Authentication | JWT, Argon2 |
| Resume Processing | PyPDF, python-docx |
| Frontend Hosting | GitHub Pages |
| Backend Hosting | Railway |
| Version Control | Git, GitHub |

---

## 📁 Project Structure

```text
TalentForgeAI/
│
├── backend/
│   ├── main.py
│   ├── auth.py
│   ├── applications.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── ResumeTools.jsx
│   ├── package.json
│   └── vite.config.js
│
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/AbhinashGochhayat/TalentForgeAI.git
cd TalentForgeAI
```

### 2. Backend Setup

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the following variables:

```env
DB_USER=your_tidb_username
DB_PASSWORD=your_tidb_password
DB_HOST=your_tidb_host
DB_PORT=4000
DB_NAME=talentforge_ai

JWT_SECRET=your_secure_jwt_secret
```

Never upload your `.env` file or database credentials to GitHub.

### 4. Run Backend

```bash
python -m uvicorn main:app --reload
```

Backend:

http://127.0.0.1:8000

API Documentation:

http://127.0.0.1:8000/docs

### 5. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

http://localhost:5173

---

## 🔗 API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Get current user |

### Jobs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/jobs` | Get all jobs |
| GET | `/jobs/{job_id}` | Get job details |
| POST | `/jobs` | Create a job |

### Applications

| Method | Endpoint | Description |
|---|---|---|
| POST | `/applications/` | Apply for a job |
| GET | `/applications/` | View applications |
| GET | `/applications/recruiter/jobs` | Recruiter job listings |
| GET | `/applications/recruiter/jobs/{job_id}/applicants` | View applicants |
| PATCH | `/applications/{application_id}/status` | Update application status |
| GET | `/applications/recruiter/analytics` | Recruitment analytics |

### Resume Tools

| Method | Endpoint | Description |
|---|---|---|
| POST | `/applications/resume/upload` | Upload resume |
| POST | `/applications/resume/match/{job_id}` | Match resume with job |

---

## ☁️ Deployment Architecture

- **GitHub Pages:** Hosts the React frontend.
- **Railway:** Hosts the FastAPI backend.
- **TiDB Cloud:** Stores user accounts, job postings, and applications.

The frontend communicates with the backend through HTTPS API requests.

---

## 🔒 Security

- Passwords are stored as secure Argon2 hashes.
- JWT tokens protect authenticated routes.
- Database credentials are stored in environment variables.
- Sensitive files are excluded through `.gitignore`.
- HTTPS is used for production connections.

---

## 👨‍💻 Author

**Abhinash Gochhayat**

B.Tech Computer Science and Engineering

GitHub: https://github.com/AbhinashGochhayat

---

## 📜 License

This project is developed as a portfolio and learning project.

