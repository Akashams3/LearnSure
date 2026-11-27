import os
import sys

# Ensure backend directory is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database.connection import SessionLocal
from app.models.student import Student
from app.models.quiz import PlacementResult, QuizAttempt

client = TestClient(app)

def test_full_pipeline():
    print("\n--- 1. Testing AI Placement Questions Generation ---")
    res = client.post("/api/ai/placement/generate", json={"topic": "Python Programming", "difficulty": "Intermediate"})
    assert res.status_code == 200, f"Error: {res.text}"
    p_data = res.json()
    assert "questions" in p_data and len(p_data["questions"]) >= 5
    print(f"[OK] Generated {len(p_data['questions'])} placement questions for {p_data['topic']}")

    print("\n--- 2. Testing AI Practice Quiz Generation ---")
    res = client.post("/api/ai/quiz/generate", json={"topic": "React", "level": "Beginner", "question_count": 3})
    assert res.status_code == 200, f"Error: {res.text}"
    q_data = res.json()
    assert len(q_data["questions"]) == 3
    print(f"[OK] Generated {len(q_data['questions'])} practice questions for {q_data['topic']}")

    print("\n--- 3. Testing AI Tutor Chat with Interactive Chips ---")
    res = client.post("/api/ai/tutor/chat", json={"topic": "Python", "message": "What is the difference between list and tuple?", "level": "Beginner"})
    assert res.status_code == 200, f"Error: {res.text}"
    chat_data = res.json()
    assert "reply" in chat_data and len(chat_data["reply"]) > 20
    suggestions = chat_data.get("suggestedQuestions") or chat_data.get("suggested_questions") or []
    assert len(suggestions) > 0
    print(f"[OK] AI Tutor replied with {len(suggestions)} follow-up chips")

    print("\n--- 4. Testing Student Registration & Token Generation ---")
    test_email = "ai_test_student@learnmate.ai"
    reg_res = client.post("/api/auth/register", json={
        "name": "Integration Tester",
        "email": test_email,
        "password": "password123",
        "topic": "Python Programming",
        "goal": "Test AI integration",
        "dailyMinutes": 30,
        "level": "Beginner",
        "role": "student"
    })
    if reg_res.status_code != 200:
        login_res = client.post("/api/auth/login", json={"email": test_email, "password": "password123"})
        token = login_res.json()["access_token"]
        student_id = login_res.json()["student"]["id"]
    else:
        token = reg_res.json()["access_token"]
        student_id = reg_res.json()["student"]["id"]
    headers = {"Authorization": f"Bearer {token}"}
    print(f"[OK] Student authenticated (ID: {student_id})")

    print("\n--- 5. Testing Placement Submission with Question & Answer Persistence ---")
    placement_payload = {
        "topic": "Python Programming",
        "questions": p_data["questions"],
        "selectedAnswers": [0, 1, 2, 0, 1],
        "assignedLevel": "Intermediate",
        "summary": "Demonstrated solid technical foundation in Python.",
        "score": 4,
        "total": 5,
        "percentage": 80.0
    }
    submit_res = client.post("/api/placement/submit", json=placement_payload, headers=headers)
    assert submit_res.status_code == 200, f"Placement submit failed: {submit_res.text}"
    saved_placement = submit_res.json()
    assert saved_placement["score"] == 4
    assert len(saved_placement.get("reviewBreakdown", [])) >= 5
    placement_id = saved_placement["id"]
    print(f"[OK] Placement saved in MySQL with review breakdown (ID: {placement_id})")

    print("\n--- 6. Testing Practice & Placement Quiz Attempt Persistence with quiz_type Column ---")
    attempt_payload = {
        "quizTitle": "React Fundamentals Practice Quiz",
        "quizType": "practice",
        "topic": "React",
        "difficulty": "Beginner",
        "moduleDay": 1,
        "questions": q_data["questions"],
        "selectedAnswers": [0, 1, 0],
        "score": 2,
        "total": 3,
        "percentage": 66.7,
        "strongAreas": ["JSX Components"],
        "weakAreas": ["State Hooks"]
    }
    attempt_res = client.post("/api/quizzes/attempts", json=attempt_payload, headers=headers)
    assert attempt_res.status_code == 200, f"Quiz attempt record failed: {attempt_res.text}"
    saved_attempt = attempt_res.json()
    assert saved_attempt["score"] == 2
    assert saved_attempt.get("quizType") == "practice" or saved_attempt.get("quiz_type") == "practice"
    assert len(saved_attempt.get("reviewBreakdown", [])) == 3
    attempt_id = saved_attempt["id"]
    print(f"[OK] Practice Quiz Attempt saved in MySQL with quiz_type='practice' (ID: {attempt_id})")

    # Also test milestone placement attempt
    placement_attempt_payload = {
        "quizTitle": "Day 2 Milestone Assessment",
        "quizType": "placement",
        "topic": "React Architecture",
        "difficulty": "Intermediate",
        "moduleDay": 2,
        "questions": q_data["questions"],
        "selectedAnswers": [0, 1, 2],
        "score": 3,
        "total": 3,
        "percentage": 100.0,
        "strongAreas": ["React Hooks"],
        "weakAreas": []
    }
    placement_attempt_res = client.post("/api/quizzes/attempts", json=placement_attempt_payload, headers=headers)
    assert placement_attempt_res.status_code == 200, f"Milestone placement attempt failed: {placement_attempt_res.text}"
    saved_placement_attempt = placement_attempt_res.json()
    assert saved_placement_attempt.get("quizType") == "placement" or saved_placement_attempt.get("quiz_type") == "placement"
    print(f"[OK] Milestone Placement Attempt saved in MySQL with quiz_type='placement' (ID: {saved_placement_attempt['id']})")

    print("\n--- 7. Testing Admin Authentication & Assessments Audit Endpoint ---")
    admin_login = client.post("/api/auth/login", json={"email": "admin@learnmate.ai", "password": "admin123"})
    assert admin_login.status_code == 200, f"Admin login failed: {admin_login.text}"
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    assessments_res = client.get("/api/admin/assessments", headers=admin_headers)
    assert assessments_res.status_code == 200, f"Assessments fetch failed: {assessments_res.text}"
    all_assessments = assessments_res.json()
    assert len(all_assessments) >= 2, f"Expected at least 2 records, got {len(all_assessments)}"
    print(f"[OK] Admin retrieved {len(all_assessments)} student assessment records")

    print("\n--- 8. Testing Admin Question-by-Question Detailed Review Breakdown ---")
    detail_res_p = client.get(f"/api/admin/assessments/placement/{placement_id}", headers=admin_headers)
    assert detail_res_p.status_code == 200, f"Placement audit detail failed: {detail_res_p.text}"
    p_detail = detail_res_p.json()
    assert len(p_detail["reviewBreakdown"]) >= 5
    first_q = p_detail["reviewBreakdown"][0]
    assert "question" in first_q and "student_answer_text" in first_q and "correct_answer_text" in first_q
    print(f"[OK] Admin reviewed Placement Assessment question audit: '{first_q['question'][:40]}...' (Student: {first_q['student_answer_text']})")

    detail_res_q = client.get(f"/api/admin/assessments/practice/{attempt_id}", headers=admin_headers)
    assert detail_res_q.status_code == 200, f"Practice quiz audit detail failed: {detail_res_q.text}"
    q_detail = detail_res_q.json()
    assert len(q_detail["reviewBreakdown"]) == 3
    print(f"[OK] Admin reviewed Practice Quiz question audit successfully")

    print("\n========================================================")
    print("ALL AI & ASSESSMENT AUDIT TESTS PASSED WITH 100% SUCCESS!")
    print("========================================================")

if __name__ == "__main__":
    test_full_pipeline()
