import sys
import os
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_student_isolation_and_topic_progression():
    print("\n--- TEST: Multi-Student Data Isolation & Topic Switching ---")

    # 1. Register Student 1: Akash (Web Development)
    akash_email = f"akash_{uuid.uuid4().hex[:6]}@learnmate.ai"
    reg1 = client.post("/api/auth/register", json={
        "name": "Akash Learner",
        "email": akash_email,
        "password": "Password123!",
        "topic": "Web Development",
        "goal": "Build modern SaaS platforms",
        "dailyMinutes": 30,
        "level": "Intermediate"
    })
    assert reg1.status_code == 201
    akash_token = reg1.json()["access_token"]
    akash_headers = {"Authorization": f"Bearer {akash_token}"}
    akash_id = reg1.json()["student"]["id"]

    # 2. Akash saves a Web Development study plan
    plan1_payload = {
        "planTitle": "7-Day Web Development Curriculum",
        "summary": "Master React, TypeScript, and Tailwind",
        "totalDays": 7,
        "topic": "Web Development",
        "modules": [
            {
                "day": 1,
                "title": "Day 1: React State & Lifecycles",
                "description": "Understand hooks and state transitions.",
                "estimatedMinutes": 30,
                "difficulty": "Intermediate",
                "keyConcepts": ["useState", "useEffect"],
                "practiceGoal": "Build a counter with history."
            }
        ]
    }
    res_plan1 = client.post("/api/study-plans", json=plan1_payload, headers=akash_headers)
    assert res_plan1.status_code == 201
    akash_plan_id = res_plan1.json()["id"]

    # 3. Register Student 2: Sarah (Data Science)
    sarah_email = f"sarah_{uuid.uuid4().hex[:6]}@learnmate.ai"
    reg2 = client.post("/api/auth/register", json={
        "name": "Sarah Analytics",
        "email": sarah_email,
        "password": "Password123!",
        "topic": "Data Science & Machine Learning",
        "goal": "Train predictive ML models",
        "dailyMinutes": 45,
        "level": "Beginner"
    })
    assert reg2.status_code == 201
    sarah_token = reg2.json()["access_token"]
    sarah_headers = {"Authorization": f"Bearer {sarah_token}"}
    sarah_id = reg2.json()["student"]["id"]

    # 4. Verify Sarah's study plans list is EMPTY (zero leakage from Akash!)
    sarah_plans_res = client.get("/api/study-plans", headers=sarah_headers)
    assert sarah_plans_res.status_code == 200
    sarah_plans = sarah_plans_res.json()
    assert len(sarah_plans) == 0, f"DATA LEAK DETECTED! Sarah received Akash's plans: {sarah_plans}"
    print("[PASS] Sarah sees 0 plans initially (no leak of Akash's Web Dev plan)")

    # 5. Sarah saves her own study plan for Data Science
    plan2_payload = {
        "planTitle": "7-Day Data Science Foundations",
        "summary": "Python Pandas, NumPy, and regression models",
        "totalDays": 7,
        "topic": "Data Science & Machine Learning",
        "modules": [
            {
                "day": 1,
                "title": "Day 1: Pandas DataFrames",
                "description": "Data wrangling with Pandas.",
                "estimatedMinutes": 45,
                "difficulty": "Beginner",
                "keyConcepts": ["DataFrames", "GroupBy"],
                "practiceGoal": "Clean customer churn dataset."
            }
        ]
    }
    res_plan2 = client.post("/api/study-plans", json=plan2_payload, headers=sarah_headers)
    assert res_plan2.status_code == 201
    sarah_plan_id = res_plan2.json()["id"]
    sarah_module_id = res_plan2.json()["modules"][0]["id"]

    # 6. Verify Sarah now has her Data Science plan and ONLY her plan
    sarah_plans_res = client.get("/api/study-plans", headers=sarah_headers)
    assert sarah_plans_res.status_code == 200
    assert len(sarah_plans_res.json()) == 1
    assert sarah_plans_res.json()[0]["topic"] == "Data Science & Machine Learning"
    assert sarah_plans_res.json()[0]["id"] == sarah_plan_id
    print("[PASS] Sarah's study plan is correctly isolated to Data Science")

    # 7. Verify Akash still only sees his Web Development plan
    akash_plans_res = client.get("/api/study-plans", headers=akash_headers)
    assert akash_plans_res.status_code == 200
    assert len(akash_plans_res.json()) == 1
    assert akash_plans_res.json()[0]["topic"] == "Web Development"
    assert akash_plans_res.json()[0]["id"] == akash_plan_id
    print("[PASS] Akash's study plan remains strictly isolated to Web Development")

    # 8. Sarah completes 100% of her module
    task_update = client.put(f"/api/study-plans/tasks/{sarah_module_id}", json={"completed": True}, headers=sarah_headers)
    assert task_update.status_code == 200
    assert task_update.json()["completed"] is True
    print("[PASS] Sarah completes 100% of her day 1 module")

    # 9. Sarah finishes track and chooses a NEW topic: "Cloud Computing & DevOps"
    sarah_update_profile = client.put("/api/students/me", json={
        "topic": "Cloud Computing & DevOps",
        "dailyMinutes": 60
    }, headers=sarah_headers)
    assert sarah_update_profile.status_code == 200
    updated_sarah = sarah_update_profile.json()
    assert updated_sarah["topic"] == "Cloud Computing & DevOps"
    assert updated_sarah["dailyMinutes"] == 60
    print("[PASS] Sarah's profile updated to new topic: Cloud Computing & DevOps (60 min/day)")

    # 10. Generate and save Sarah's new curriculum for Cloud Computing
    new_track_payload = {
        "planTitle": "7-Day Cloud Computing & DevOps Curriculum",
        "summary": "Containerization with Docker, Kubernetes, and CI/CD pipelines",
        "totalDays": 7,
        "topic": "Cloud Computing & DevOps",
        "modules": [
            {
                "day": 1,
                "title": "Day 1: Docker Containers & Images",
                "description": "Multi-stage Docker builds and layers.",
                "estimatedMinutes": 60,
                "difficulty": "Intermediate",
                "keyConcepts": ["Dockerfile", "Layers", "Volumes"],
                "practiceGoal": "Containerize a microservice."
            }
        ]
    }
    sarah_new_plan = client.post("/api/study-plans", json=new_track_payload, headers=sarah_headers)
    assert sarah_new_plan.status_code == 201
    assert sarah_new_plan.json()["topic"] == "Cloud Computing & DevOps"
    print("[PASS] Sarah's new Cloud Computing track saved successfully")

    # 11. Verify Akash is STILL untouched and still on Web Development
    akash_prof = client.get("/api/students/me", headers=akash_headers).json()
    assert akash_prof["topic"] == "Web Development"
    print("[PASS] Akash profile remains completely unaffected (Web Development)")

    print("\nALL MULTI-STUDENT ISOLATION & TOPIC SWITCHING TESTS PASSED!")

if __name__ == "__main__":
    test_student_isolation_and_topic_progression()
