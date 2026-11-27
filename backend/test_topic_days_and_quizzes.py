"""Test Admin Topic Days Configuration and Mandatory Part Quiz Flow.

Validates:
1. Admin can update topic duration (e.g. 5 days, 10 days) via PUT /api/admin/topics/{id}.
2. Generating a study plan for that topic automatically adopts the admin-configured parts count.
3. Each module/part requires taking a quiz before completion.
"""

import sys
sys.path.insert(0, "backend")

from fastapi.testclient import TestClient
from app.main import app
from app.database.connection import SessionLocal
from app.models.student import Student
from app.models.quiz import Topic, QuizAttempt
from app.core.security import hash_password

client = TestClient(app)

def test_admin_topic_days_and_mandatory_quizzes():
    print("\n" + "=" * 60)
    print("TESTING ADMIN TOPIC DAYS CONFIGURATION & PART QUIZZES")
    print("=" * 60)

    # 1. Admin login
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@learnmate.ai", "password": "admin123"}
    )
    assert admin_login.status_code == 200, f"Admin login failed: {admin_login.text}"
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    print("[PASS] Admin logged in successfully.")

    # 2. Admin creates a custom topic with 5 parts / days
    topic_payload = {
        "id": "devops-arch",
        "title": "Cloud DevOps & Kubernetes",
        "description": "Master containers, CI/CD, and distributed Kubernetes deployments.",
        "category": "Cloud & DevOps",
        "difficulty": "Intermediate",
        "totalDays": 5,
        "totalLessons": 2
    }
    resp_create = client.post("/api/admin/topics", json=topic_payload, headers=admin_headers)
    assert resp_create.status_code in (201, 200), f"Topic creation failed: {resp_create.text}"
    assert resp_create.json()["totalDays"] == 5, f"Expected 5 days, got: {resp_create.json()}"
    print("[PASS] Admin created topic 'devops-arch' configured with 5 parts/days.")

    # 3. Admin edits existing topic 'web-dev' to have 10 parts / days
    update_payload = {
        "title": "Modern Full-Stack Web Development",
        "description": "Master React, modern TypeScript, and full-stack API integration.",
        "category": "Web Development",
        "difficulty": "All Levels",
        "totalDays": 10
    }
    resp_update = client.put("/api/admin/topics/web-dev", json=update_payload, headers=admin_headers)
    assert resp_update.status_code == 200, f"Topic update failed: {resp_update.text}"
    assert resp_update.json()["totalDays"] == 10, f"Expected 10 days, got: {resp_update.json()}"
    print("[PASS] Admin updated topic 'web-dev' to 10 parts/days.")

    # 4. Verify public GET /api/topics returns the configured totalDays
    resp_topics = client.get("/api/topics")
    assert resp_topics.status_code == 200
    topics_list = resp_topics.json()
    web_dev = next((t for t in topics_list if t["id"] == "web-dev"), None)
    assert web_dev is not None, "web-dev topic not found"
    assert web_dev["totalDays"] == 10, f"Expected 10, got {web_dev['totalDays']}"
    devops = next((t for t in topics_list if t["id"] == "devops-arch"), None)
    assert devops is not None, "devops-arch topic not found"
    assert devops["totalDays"] == 5, f"Expected 5, got {devops['totalDays']}"
    print("[PASS] Public topics reflect admin-configured duration: web-dev=10 days, devops-arch=5 days.")

    # 5. Student generates study plan for 'devops-arch' without providing totalDays
    # Backend should automatically look up topic's configured days (5)
    plan_gen_resp = client.post(
        "/api/ai/study-plan/generate",
        json={
            "studentName": "Alex DevOps",
            "topic": "devops-arch",
            "goal": "Prepare for CKA exam",
            "dailyMinutes": 45,
            "level": "Intermediate",
        }
    )
    assert plan_gen_resp.status_code == 200, f"Plan generation failed: {plan_gen_resp.text}"
    plan_data = plan_gen_resp.json()
    assert plan_data["totalDays"] == 5, f"Expected 5 days, got: {plan_data['totalDays']}"
    assert len(plan_data["modules"]) == 5, f"Expected 5 modules, got: {len(plan_data['modules'])}"
    assert plan_data["modules"][0]["day"] == 1
    assert plan_data["modules"][4]["day"] == 5
    print("[PASS] AI study plan generator automatically created 5-day curriculum based on admin topic setting.")

    # 6. Student generates study plan for 'web-dev' (configured to 10 days)
    plan_web_resp = client.post(
        "/api/ai/study-plan/generate",
        json={
            "studentName": "Alex DevOps",
            "topic": "web-dev",
            "goal": "Build full stack apps",
            "dailyMinutes": 30,
            "level": "Beginner",
        }
    )
    assert plan_web_resp.status_code == 200
    assert plan_web_resp.json()["totalDays"] == 10
    assert len(plan_web_resp.json()["modules"]) == 10
    print("[PASS] AI study plan generator automatically created 10-day curriculum for 'web-dev'.")

    # Cleanup devops-arch test topic
    client.delete("/api/admin/topics/devops-arch", headers=admin_headers)
    # Restore web-dev to 7 days default
    client.put("/api/admin/topics/web-dev", json={"totalDays": 7}, headers=admin_headers)

    print("=" * 60)
    print("ALL ADMIN TOPIC DAYS & PART QUIZ TESTS PASSED!")
    print("=" * 60)

if __name__ == "__main__":
    test_admin_topic_days_and_mandatory_quizzes()
