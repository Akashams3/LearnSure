# LearnMate AI - Backend API (FastAPI + MySQL)

A high-performance, modular backend built with **FastAPI**, **SQLAlchemy ORM**, **PyMySQL**, **Pydantic v2**, and **JWT Authentication**.

---

## 📁 Project Structure

```
backend/
├── app/
│   ├── main.py                  # FastAPI application entrypoint & middleware
│   │
│   ├── database/
│   │   ├── connection.py        # MySQL engine, sessionmaker, and Base
│   │   ├── models.py            # Database model registry
│   │   └── seeder.py            # Default seed data populator
│   │
│   ├── models/                  # SQLAlchemy ORM Models
│   │   ├── student.py           # Student & StudentPreference
│   │   ├── quiz.py              # Topic, Lesson, Quiz, QuizQuestion, PlacementResult, QuizAttempt
│   │   ├── study_plan.py        # StudyPlan & StudyModule
│   │   └── progress.py          # ActivityLog
│   │
│   ├── schemas/                 # Pydantic Request & Response Validation
│   │   ├── student.py           # Auth, Profile, Preferences
│   │   ├── quiz.py              # Quizzes, Lessons, Topics, Submissions
│   │   ├── study_plan.py        # Study plans & task updates
│   │   ├── progress.py          # Activity logs & progress summaries
│   │   └── ai.py                # AI and rule-based mock schemas
│   │
│   ├── routers/                 # API Route Controllers
│   │   ├── auth.py              # Registration & Login (/api/auth)
│   │   ├── students.py          # Student profile management (/api/students)
│   │   ├── preferences.py       # Learning preferences (/api/preferences)
│   │   ├── placement.py         # Diagnostic placement quiz (/api/placement)
│   │   ├── study_plans.py       # Adaptive study plans & tasks (/api/study-plans)
│   │   ├── quizzes.py           # Practice quizzes & results (/api/quizzes, /api/results)
│   │   ├── topics.py            # Topic catalog & lesson reader (/api/topics, /api/lessons)
│   │   ├── progress.py          # Student streak & stats (/api/progress)
│   │   └── ai.py                # AI-assisted endpoints with rule-based logic (/api/ai)
│   │
│   ├── services/                # Business Logic Services
│   │   ├── auth_service.py      # Password hashing, JWT creation & token resolution
│   │   ├── quiz_service.py      # Placement scoring rules & quiz evaluation
│   │   └── progress_service.py  # Progress tracking, streaks, & activity metrics
│   │
│   └── core/                    # Core Configuration & Utilities
│       ├── config.py            # Pydantic Settings & environment variables
│       └── security.py          # Bcrypt hashing & PyJWT encode/decode
│
├── alembic/                     # Database migrations
├── test_api.py                  # Integration test suite (26 passing tests)
├── requirements.txt             # Python dependencies
├── .env                         # Local environment configuration
└── README.md                    # Documentation
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.10+
- MySQL Server 8.0+ running on `localhost:3306`

### 2. Environment Configuration
The `.env` file is pre-configured with the local MySQL credentials:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=1234
DB_NAME=learnmate_db
DATABASE_URL=mysql+pymysql://root:1234@localhost:3306/learnmate_db
JWT_SECRET=learnmate_ai_jwt_secret_key_change_in_production_99882233
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

### 3. Activate Virtual Environment & Install Dependencies
```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 4. Seed Database (Automatic on Startup)
Tables and initial seed data (topics, lessons, placement questions, sample quizzes) are created automatically when starting the server or by running:
```powershell
$env:PYTHONPATH = "backend"
python -m app.database.seeder
```

### 5. Run the Server
```powershell
$env:PYTHONPATH = "backend"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive Swagger documentation is available at:
👉 **`http://localhost:8000/docs`**  
ReDoc is available at:
👉 **`http://localhost:8000/redoc`**

---

## 📡 API Reference

### 1. Core Non-AI APIs (Fully Implemented)

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/auth/register` | `POST` | Register a new student account (returns JWT token & profile) |
| `/api/auth/login` | `POST` | Authenticate student and obtain Bearer JWT token |
| `/api/students/me` | `GET` | Get current student's profile & streak info |
| `/api/students/me` | `PUT` | Update current student's profile information |
| `/api/preferences` | `POST` | Save learning preferences (topic, daily minutes, goals) |
| `/api/preferences` | `GET` | Retrieve student's saved preferences |
| `/api/placement/questions` | `GET` | Retrieve predefined placement diagnostic questions |
| `/api/placement/submit` | `POST` | Submit answers; evaluates score and assigns proficiency level |
| `/api/placement/result` | `GET` | Retrieve latest placement result for current student |
| `/api/study-plans` | `GET` | Retrieve study plans with module milestones |
| `/api/study-plans` | `POST` | Save a new study plan |
| `/api/study-plans/tasks/{id}` | `PUT` | Mark task completed / update status and streak |
| `/api/topics` | `GET` | Retrieve available learning topics |
| `/api/lessons/{id}` | `GET` | Retrieve lesson content and markdown material |
| `/api/quizzes` | `GET` | Retrieve available practice quizzes (filterable) |
| `/api/quizzes` | `POST` | Create and save predefined quizzes |
| `/api/quizzes/{id}/submit` | `POST` | Submit quiz answers, calculate score, evaluate strengths/weaknesses |
| `/api/results` | `GET` | Retrieve student quiz attempt history |
| `/api/progress` | `GET` | Retrieve overall progress, streak days, total minutes, & 7-day chart |

---

### 2. Rule-Based Proficiency Evaluation Logic

When submitting placement tests (`POST /api/placement/submit`):
- **0% – 40%** $\rightarrow$ **Beginner**: Focuses on core mental models, syntax fundamentals, and guided setup.
- **41% – 70%** $\rightarrow$ **Intermediate**: Focuses on architecture, asynchronous flows, and state management.
- **71% – 100%** $\rightarrow$ **Advanced**: Focuses on high-concurrency scaling, performance profiling, and optimization.

---

### 3. AI APIs (Rule-Based & Temporary Logic)

These endpoints implement smart, deterministic logic so that the frontend functions seamlessly without external LLM dependencies:

| Endpoint | Method | Functionality |
| :--- | :--- | :--- |
| `/api/ai/study-plan/generate` | `POST` | Generates 7-day structured study curriculum adapted to level and goals |
| `/api/ai/tutor/chat` | `POST` | Interactive tutor responding to questions, code examples, comparisons, and quizzes |
| `/api/ai/placement/generate` | `POST` | Dynamically produces topic-specific placement questions |
| `/api/ai/quiz/generate` | `POST` | Generates topic-focused practice quiz questions |
| `/api/ai/answer/evaluate` | `POST` | Evaluates descriptive answers via keyword and rubric matching |
| `/api/ai/recommendations` | `GET` | Recommends topics based on student's lowest quiz scores and weak areas |
| `/api/ai/explain` | `POST` | Generates structured explanations, key points, and code snippets |

---

## 🧪 Testing

Run the full end-to-end integration test suite:
```powershell
$env:PYTHONPATH = "backend"
.\backend\venv\Scripts\python.exe backend\test_api.py
```
**Test Results:**
- 26 / 26 test cases passed ✅
- Covers registration, login, profiles, placement assessment, study plans, task completion, topics, lessons, quizzes, results, progress, and all AI endpoints.
