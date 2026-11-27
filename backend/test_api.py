import sys
import os
import uuid

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def run_tests():
    print("==================================================")
    print("STARTING BACKEND API INTEGRATION TEST SUITE")
    print("==================================================")

    # 0. Health check
    res = client.get("/api/health")
    assert res.status_code == 200, f"Health check failed: {res.text}"
    print("[PASS] GET /api/health")

    # 1. Register student
    unique_email = f"student_{uuid.uuid4().hex[:6]}@learnmate.ai"
    reg_payload = {
        "name": "Jane Developer",
        "email": unique_email,
        "password": "Password123!",
        "topic": "Python Programming",
        "goal": "Build robust FastAPI backend services",
        "dailyMinutes": 45,
        "level": "Beginner"
    }
    res = client.post("/api/auth/register", json=reg_payload)
    assert res.status_code == 201, f"Registration failed: {res.text}"
    data = res.json()
    token = data["access_token"]
    student_id = data["student"]["id"]
    headers = {"Authorization": f"Bearer {token}"}
    print(f"[PASS] POST /api/auth/register -> Registered student ID: {student_id}")

    # 2. Login
    login_payload = {
        "email": unique_email,
        "password": "Password123!"
    }
    res = client.post("/api/auth/login", json=login_payload)
    assert res.status_code == 200, f"Login failed: {res.text}"
    print("[PASS] POST /api/auth/login")

    # 3. Get Student Profile
    res = client.get("/api/students/me", headers=headers)
    assert res.status_code == 200, f"Get profile failed: {res.text}"
    profile = res.json()
    assert profile["email"] == unique_email
    print(f"[PASS] GET /api/students/me -> Student: {profile['name']}")

    # 4. Update Student Profile
    update_payload = {
        "dailyMinutes": 60,
        "goal": "Master Full-Stack and Distributed Systems"
    }
    res = client.put("/api/students/me", json=update_payload, headers=headers)
    assert res.status_code == 200, f"Update profile failed: {res.text}"
    updated_profile = res.json()
    assert updated_profile["dailyMinutes"] == 60
    print("[PASS] PUT /api/students/me -> Updated dailyMinutes to 60")

    # 5. Save Learning Preferences
    pref_payload = {
        "topic": "Python Programming",
        "goal": "Master Full-Stack and Distributed Systems",
        "dailyMinutes": 60,
        "preferredDifficulty": "Intermediate",
        "reminderNotifications": True
    }
    res = client.post("/api/preferences", json=pref_payload, headers=headers)
    assert res.status_code == 200, f"Save preferences failed: {res.text}"
    print("[PASS] POST /api/preferences")

    # 6. Retrieve Preferences
    res = client.get("/api/preferences", headers=headers)
    assert res.status_code == 200, f"Get preferences failed: {res.text}"
    assert res.json()["preferredDifficulty"] == "Intermediate"
    print("[PASS] GET /api/preferences")

    # 7. Placement Questions
    res = client.get("/api/placement/questions?topic=Python%20Programming")
    assert res.status_code == 200, f"Get placement questions failed: {res.text}"
    pq_list = res.json()
    assert len(pq_list) > 0, "No placement questions returned"
    print(f"[PASS] GET /api/placement/questions -> {len(pq_list)} questions returned")

    # 8. Submit Placement Answers
    # Answer 4 out of 5 correctly (80% -> Advanced level)
    submission_answers = []
    for i, q in enumerate(pq_list):
        # pick correct answer for first 4, wrong for 5th
        choice = q["correctIndex"] if i < 4 else (q["correctIndex"] + 1) % len(q["options"])
        submission_answers.append({"questionId": q["id"], "selectedIndex": choice})

    placement_submit_payload = {
        "topic": "Python Programming",
        "answers": submission_answers
    }
    res = client.post("/api/placement/submit", json=placement_submit_payload, headers=headers)
    assert res.status_code == 200, f"Placement submit failed: {res.text}"
    p_result = res.json()
    assert p_result["percentage"] >= 70.0
    assert p_result["assignedLevel"] == "Advanced"
    print(f"[PASS] POST /api/placement/submit -> Score: {p_result['score']}/{p_result['total']} ({p_result['percentage']}%) -> Level: {p_result['assignedLevel']}")

    # 9. Get Placement Result
    res = client.get("/api/placement/result", headers=headers)
    assert res.status_code == 200, f"Get placement result failed: {res.text}"
    assert res.json()["assignedLevel"] == "Advanced"
    print("[PASS] GET /api/placement/result")

    # 10. Save Study Plan
    plan_payload = {
        "planTitle": "7-Day Advanced Python Track",
        "summary": "Master async programming, FastAPI, and database optimization.",
        "totalDays": 7,
        "topic": "Python Programming",
        "modules": [
            {
                "day": 1,
                "title": "Day 1: Async Python & Event Loops",
                "description": "Understand asyncio, coroutines, and tasks.",
                "estimatedMinutes": 45,
                "difficulty": "Advanced",
                "keyConcepts": ["Asyncio", "Event Loop", "Awaiting"],
                "practiceGoal": "Write an asynchronous worker with concurrency limits."
            },
            {
                "day": 2,
                "title": "Day 2: FastAPI Dependency Injection",
                "description": "Clean DI patterns and testing with overrides.",
                "estimatedMinutes": 45,
                "difficulty": "Advanced",
                "keyConcepts": ["FastAPI Depends", "Testing overrides"],
                "practiceGoal": "Implement JWT auth dependency."
            }
        ]
    }
    res = client.post("/api/study-plans", json=plan_payload, headers=headers)
    assert res.status_code == 201, f"Save study plan failed: {res.text}"
    saved_plan = res.json()
    first_task_id = saved_plan["modules"][0]["id"]
    print(f"[PASS] POST /api/study-plans -> Saved Plan ID: {saved_plan['id']}")

    # 11. Retrieve Study Plans
    res = client.get("/api/study-plans", headers=headers)
    assert res.status_code == 200, f"Get study plans failed: {res.text}"
    plans = res.json()
    assert len(plans) >= 1
    print(f"[PASS] GET /api/study-plans -> Retrieved {len(plans)} plans")

    # 12. Update Task Completion
    task_res = client.put(f"/api/study-plans/tasks/{first_task_id}", json={"completed": True}, headers=headers)
    assert task_res.status_code == 200, f"Update task status failed: {task_res.text}"
    assert task_res.json()["completed"] is True
    print(f"[PASS] PUT /api/study-plans/tasks/{first_task_id} -> Task marked completed")

    # 13. Retrieve Topics
    res = client.get("/api/topics")
    assert res.status_code == 200, f"Get topics failed: {res.text}"
    topics = res.json()
    assert len(topics) > 0
    print(f"[PASS] GET /api/topics -> {len(topics)} topics retrieved")

    # 14. Retrieve Lesson Content
    lesson_id = "lesson-web-1"
    res = client.get(f"/api/lessons/{lesson_id}")
    assert res.status_code == 200, f"Get lesson failed: {res.text}"
    lesson = res.json()
    assert lesson["id"] == lesson_id
    print(f"[PASS] GET /api/lessons/{lesson_id} -> Title: {lesson['title']}")

    # 15. Retrieve Available Quizzes
    res = client.get("/api/quizzes")
    assert res.status_code == 200, f"Get quizzes failed: {res.text}"
    quizzes = res.json()
    assert len(quizzes) > 0
    quiz_id = quizzes[0]["id"]
    print(f"[PASS] GET /api/quizzes -> {len(quizzes)} quizzes available")

    # 16. Create/Save Predefined Quiz
    new_quiz_payload = {
        "title": "Python Async Fundamentals",
        "topic": "Python Programming",
        "difficulty": "Intermediate",
        "questions": [
            {
                "question": "What keyword defines a coroutine function in Python?",
                "options": ["async def", "def async", "coroutine def", "task def"],
                "correctIndex": 0,
                "difficulty": "Intermediate",
                "explanation": "In Python 3.5+, 'async def' defines native coroutines.",
                "conceptTag": "Asyncio Syntax"
            },
            {
                "question": "Which module in Python standard library provides asynchronous I/O?",
                "options": ["threading", "asyncio", "multiprocessing", "socket"],
                "correctIndex": 1,
                "difficulty": "Intermediate",
                "explanation": "asyncio is the standard library foundation for concurrent Python code.",
                "conceptTag": "Asyncio Library"
            }
        ]
    }
    res = client.post("/api/quizzes", json=new_quiz_payload)
    assert res.status_code == 201, f"Create quiz failed: {res.text}"
    created_quiz = res.json()
    created_quiz_id = created_quiz["id"]
    print(f"[PASS] POST /api/quizzes -> Created Quiz ID: {created_quiz_id}")

    # 17. Submit Quiz Answers and Calculate Score
    quiz_submit_payload = {
        "answers": [0, 1]  # both correct
    }
    res = client.post(f"/api/quizzes/{created_quiz_id}/submit", json=quiz_submit_payload, headers=headers)
    assert res.status_code == 200, f"Submit quiz failed: {res.text}"
    attempt = res.json()
    assert attempt["score"] == 2
    assert attempt["percentage"] == 100.0
    print(f"[PASS] POST /api/quizzes/{created_quiz_id}/submit -> Scored: {attempt['score']}/{attempt['total']} ({attempt['percentage']}%)")

    # 18. Retrieve Quiz Results
    res = client.get("/api/results", headers=headers)
    assert res.status_code == 200, f"Get results failed: {res.text}"
    results = res.json()
    assert len(results) >= 1
    print(f"[PASS] GET /api/results -> {len(results)} attempt(s) found")

    # 19. Retrieve Student Progress
    res = client.get("/api/progress", headers=headers)
    assert res.status_code == 200, f"Get progress failed: {res.text}"
    progress = res.json()
    assert progress["modulesCompleted"] >= 1
    assert progress["quizzesCompleted"] >= 1
    assert len(progress["last7Days"]) == 7
    print(f"[PASS] GET /api/progress -> Streak: {progress['streakDays']} days, Total Minutes: {progress['totalMinutesLearned']} min, Avg Score: {progress['averageScore']}%")

    # -------------------------------------------------------------------
    # AI Endpoints with Rule-Based Logic
    # -------------------------------------------------------------------
    print("\n--- Testing AI Endpoints (Rule-Based Temporary Logic) ---")

    # 20. /api/ai/study-plan/generate
    ai_plan_payload = {
        "studentName": "Jane Developer",
        "topic": "Distributed Systems",
        "goal": "Production microservices",
        "dailyMinutes": 45,
        "level": "Advanced",
        "weakAreas": ["Consensus Algorithms"]
    }
    res = client.post("/api/ai/study-plan/generate", json=ai_plan_payload)
    assert res.status_code == 200, f"AI study plan failed: {res.text}"
    ai_plan = res.json()
    assert len(ai_plan["modules"]) == 7
    print(f"[PASS] POST /api/ai/study-plan/generate -> {ai_plan['planTitle']} ({len(ai_plan['modules'])} days)")

    # 21. /api/ai/tutor/chat
    chat_payload = {
        "studentName": "Jane",
        "topic": "Python Programming",
        "message": "Can you give me an example of async error handling in FastAPI?",
        "history": []
    }
    res = client.post("/api/ai/tutor/chat", json=chat_payload)
    assert res.status_code == 200, f"AI tutor chat failed: {res.text}"
    chat_res = res.json()
    assert len(chat_res["reply"]) > 50
    assert len(chat_res["suggestedQuestions"]) >= 2
    print(f"[PASS] POST /api/ai/tutor/chat -> Got reply ({len(chat_res['reply'])} chars) with {len(chat_res['suggestedQuestions'])} suggestions")

    # 22. /api/ai/placement/generate
    res = client.post("/api/ai/placement/generate", json={"topic": "Cloud Computing"})
    assert res.status_code == 200, f"AI placement generate failed: {res.text}"
    assert len(res.json()["questions"]) > 0
    print("[PASS] POST /api/ai/placement/generate")

    # 23. /api/ai/quiz/generate
    res = client.post("/api/ai/quiz/generate", json={"topic": "Docker & Containers", "questionCount": 3})
    assert res.status_code == 200, f"AI quiz generate failed: {res.text}"
    assert len(res.json()["questions"]) == 3
    print("[PASS] POST /api/ai/quiz/generate -> 3 questions generated")

    # 24. /api/ai/answer/evaluate
    eval_payload = {
        "question": "What is the benefit of dependency injection in web frameworks?",
        "studentAnswer": "Dependency injection decouples components, allows clean testing through mocks, and defines explicit contracts for services and databases.",
        "conceptTag": "Software Architecture"
    }
    res = client.post("/api/ai/answer/evaluate", json=eval_payload)
    assert res.status_code == 200, f"AI evaluate failed: {res.text}"
    eval_res = res.json()
    assert eval_res["isCorrect"] is True
    print(f"[PASS] POST /api/ai/answer/evaluate -> Score: {eval_res['score']}/100, isCorrect: {eval_res['isCorrect']}")

    # 25. /api/ai/recommendations
    res = client.get("/api/ai/recommendations", headers=headers)
    assert res.status_code == 200, f"AI recommendations failed: {res.text}"
    assert len(res.json()["recommendations"]) > 0
    print(f"[PASS] GET /api/ai/recommendations -> {len(res.json()['recommendations'])} recommendations returned")

    # 26. /api/ai/explain
    explain_payload = {
        "topic": "Python",
        "concept": "FastAPI Dependency Injection"
    }
    res = client.post("/api/ai/explain", json=explain_payload)
    assert res.status_code == 200, f"AI explain failed: {res.text}"
    explain_res = res.json()
    assert len(explain_res["keyPoints"]) > 0
    print(f"[PASS] POST /api/ai/explain -> Concept: {explain_res['concept']}")

    # Cleanup test student
    from app.database.connection import SessionLocal
    from app.models.student import Student
    from app.models.quiz import QuizAttempt
    from app.models.study_plan import StudyPlan, StudyModule
    clean_db = SessionLocal()
    clean_db.query(QuizAttempt).filter(QuizAttempt.student_id == student_id).delete()
    for p in clean_db.query(StudyPlan).filter(StudyPlan.student_id == student_id).all():
        clean_db.query(StudyModule).filter(StudyModule.plan_id == p.id).delete()
        clean_db.delete(p)
    clean_db.query(Student).filter(Student.id == student_id).delete()
    clean_db.commit()
    clean_db.close()

    print("==================================================")
    print("ALL 26 TEST CASES PASSED SUCCESSFULLY & CLEANED UP!")
    print("==================================================")

if __name__ == "__main__":
    run_tests()
