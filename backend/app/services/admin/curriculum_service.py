"""Admin curriculum management service: Topics CRUD, Lessons CRUD, and Study Plan administration."""

import uuid
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.quiz import Lesson, Topic
from app.models.student import Student
from app.models.study_plan import StudyModule, StudyPlan


def _parse_outcomes(outcomes_raw: Any) -> List[str]:
    if isinstance(outcomes_raw, str):
        return [o.strip() for o in outcomes_raw.splitlines() if o.strip()]
    return [str(o).strip() for o in (outcomes_raw or []) if str(o).strip()]


def _serialize_topic(topic: Topic) -> Dict[str, Any]:
    return {
        "id": topic.id,
        "title": topic.title,
        "description": topic.description,
        "category": topic.category,
        "difficulty": topic.difficulty,
        "totalLessons": topic.total_lessons,
        "totalDays": topic.total_days,
        "finalProjectTitle": topic.final_project_title,
        "finalProjectDescription": topic.final_project_description,
        "finalProjectOutcomes": topic.final_project_outcomes or [],
    }


def _serialize_lesson(lesson: Lesson) -> Dict[str, Any]:
    return {
        "id": lesson.id,
        "topicId": lesson.topic_id,
        "title": lesson.title,
        "difficulty": lesson.difficulty,
        "summary": lesson.summary,
        "content": lesson.content,
        "keyTakeaways": lesson.key_takeaways or [],
        "orderIndex": lesson.order_index,
    }


def _serialize_module(m: StudyModule) -> Dict[str, Any]:
    return {
        "id": m.id,
        "day": m.day,
        "title": m.title,
        "description": m.description,
        "estimatedMinutes": m.estimated_minutes,
        "difficulty": m.difficulty,
        "keyConcepts": m.key_concepts or [],
        "practiceGoal": m.practice_goal,
        "completed": m.completed,
    }


def create_topic_record(data: dict, db: Session) -> Dict[str, Any]:
    """Create a new learning curriculum topic with optional Admin Final Capstone configuration."""
    topic_id = data.get("id") or f"topic-{uuid.uuid4().hex[:6]}"
    if db.query(Topic).filter(Topic.id == topic_id).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Topic ID already exists")

    total_days = max(1, min(60, int(data.get("totalDays", data.get("total_days", 7)) or 7)))
    outcomes_list = _parse_outcomes(data.get("finalProjectOutcomes", data.get("final_project_outcomes", [])))
    title = str(data.get("title", "New Topic")).strip()
    fp_title = (data.get("finalProjectTitle") or data.get("final_project_title") or "").strip() or f"{title} Final Capstone Project"
    fp_desc = (data.get("finalProjectDescription") or data.get("final_project_description") or "").strip() or f"Build a production-ready software project demonstrating mastery of {title}."
    if not outcomes_list:
        outcomes_list = [
            f"Core implementation demonstrating {title}",
            "Clean modular architecture & error handling",
            "Verifiable tests or demonstration scripts",
        ]

    topic = Topic(
        id=topic_id,
        title=title,
        description=data.get("description", ""),
        category=data.get("category", "General Computing"),
        difficulty=data.get("difficulty", "All Levels"),
        total_lessons=int(data.get("totalLessons", data.get("total_lessons", 0)) or 0),
        total_days=total_days,
        final_project_title=fp_title,
        final_project_description=fp_desc,
        final_project_outcomes=outcomes_list,
    )
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return _serialize_topic(topic)


def update_topic_record(topic_id: str, data: dict, db: Session) -> Dict[str, Any]:
    """Update an existing curriculum topic, duration, and final project config."""
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Topic '{topic_id}' not found")

    if data.get("title"):
        topic.title = data["title"].strip()
    if "description" in data and data["description"] is not None:
        topic.description = data["description"].strip()
    if data.get("category"):
        topic.category = data["category"].strip()
    if data.get("difficulty"):
        topic.difficulty = data["difficulty"].strip()
    if "totalLessons" in data or "total_lessons" in data:
        topic.total_lessons = int(data.get("totalLessons", data.get("total_lessons", topic.total_lessons)))
    if "totalDays" in data or "total_days" in data:
        days_val = int(data.get("totalDays", data.get("total_days", getattr(topic, "total_days", 7) or 7)))
        topic.total_days = max(1, min(60, days_val))
    if "finalProjectTitle" in data or "final_project_title" in data:
        fp_t = data.get("finalProjectTitle", data.get("final_project_title"))
        topic.final_project_title = fp_t.strip() if fp_t else None
    if "finalProjectDescription" in data or "final_project_description" in data:
        fp_d = data.get("finalProjectDescription", data.get("final_project_description"))
        topic.final_project_description = fp_d.strip() if fp_d else None
    if "finalProjectOutcomes" in data or "final_project_outcomes" in data:
        topic.final_project_outcomes = _parse_outcomes(
            data.get("finalProjectOutcomes", data.get("final_project_outcomes", []))
        )

    db.commit()
    db.refresh(topic)
    return _serialize_topic(topic)


def delete_topic_record(topic_id: str, db: Session) -> Dict[str, str]:
    """Delete a topic and its associated lessons."""
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")
    title = topic.title
    db.delete(topic)
    db.commit()
    return {"message": f"Topic '{title}' deleted successfully."}


def create_lesson_record(data: dict, db: Session) -> Dict[str, Any]:
    """Add a new lesson to an existing topic."""
    topic_id = data.get("topicId") or data.get("topic_id")
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target topic not found")

    lesson = Lesson(
        id=data.get("id") or f"lesson-{uuid.uuid4().hex[:6]}",
        topic_id=topic.id,
        title=data.get("title", "New Lesson"),
        difficulty=data.get("difficulty", "Beginner"),
        summary=data.get("summary", ""),
        content=data.get("content", "# New Lesson Content"),
        key_takeaways=data.get("keyTakeaways", data.get("key_takeaways", [])) or [],
        order_index=int(data.get("orderIndex", data.get("order_index", 1)) or 1),
    )
    db.add(lesson)
    topic.total_lessons += 1
    db.commit()
    db.refresh(lesson)
    return _serialize_lesson(lesson)


def list_lessons_records(topic_id: Optional[str], db: Session) -> List[Dict[str, Any]]:
    """Retrieve all lessons, optionally filtered by topic."""
    query = db.query(Lesson)
    if topic_id:
        query = query.filter(Lesson.topic_id == topic_id)
    return [_serialize_lesson(l) for l in query.order_by(Lesson.order_index).all()]


def update_lesson_record(lesson_id: str, data: dict, db: Session) -> Dict[str, Any]:
    """Edit an existing lesson."""
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    if data.get("title"):
        lesson.title = data["title"].strip()
    if data.get("difficulty"):
        lesson.difficulty = data["difficulty"].strip()
    if "summary" in data and data["summary"] is not None:
        lesson.summary = data["summary"].strip()
    if "content" in data and data["content"] is not None:
        lesson.content = data["content"]
    if "keyTakeaways" in data or "key_takeaways" in data:
        lesson.key_takeaways = data.get("keyTakeaways", data.get("key_takeaways", []))
    new_topic_id = data.get("topicId") or data.get("topic_id")
    if new_topic_id and new_topic_id != lesson.topic_id:
        lesson.topic_id = new_topic_id

    db.commit()
    db.refresh(lesson)
    return _serialize_lesson(lesson)


def delete_lesson_record(lesson_id: str, db: Session) -> Dict[str, str]:
    """Delete a specific lesson."""
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    topic = db.query(Topic).filter(Topic.id == lesson.topic_id).first()
    if topic and topic.total_lessons > 0:
        topic.total_lessons -= 1

    title = lesson.title
    db.delete(lesson)
    db.commit()
    return {"message": f"Lesson '{title}' deleted successfully."}


def list_all_study_plans(db: Session) -> List[Dict[str, Any]]:
    """Retrieve all student study plans with module milestones and owner details."""
    plans = db.query(StudyPlan).order_by(StudyPlan.generated_at.desc()).all()
    result = []
    for p in plans:
        student = db.query(Student).filter(Student.id == p.student_id).first()
        result.append(
            {
                "id": p.id,
                "studentId": p.student_id,
                "studentName": student.name if student else "Unknown Student",
                "studentEmail": student.email if student else "N/A",
                "planTitle": p.plan_title,
                "topic": p.topic,
                "summary": p.summary,
                "totalDays": p.total_days,
                "isActive": p.is_active,
                "generatedAt": p.generated_at.isoformat() if p.generated_at else None,
                "modules": [_serialize_module(m) for m in p.modules],
            }
        )
    return result


def update_study_plan_record(plan_id: str, data: dict, db: Session) -> Dict[str, Any]:
    """Edit an existing study plan and its modules."""
    plan = db.query(StudyPlan).filter(StudyPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study plan not found")

    if data.get("planTitle"):
        plan.plan_title = data["planTitle"].strip()
    if data.get("topic"):
        plan.topic = data["topic"].strip()
    if "summary" in data and data["summary"] is not None:
        plan.summary = data["summary"].strip()
    if "totalDays" in data and data["totalDays"] is not None:
        plan.total_days = int(data["totalDays"])

    if isinstance(data.get("modules"), list):
        for mod_data in data["modules"]:
            mod_id = mod_data.get("id")
            if not mod_id:
                continue
            m = (
                db.query(StudyModule)
                .filter(StudyModule.id == mod_id, StudyModule.plan_id == plan.id)
                .first()
            )
            if not m:
                continue
            if "title" in mod_data and mod_data["title"] is not None:
                m.title = mod_data["title"]
            if "description" in mod_data and mod_data["description"] is not None:
                m.description = mod_data["description"]
            if "estimatedMinutes" in mod_data and mod_data["estimatedMinutes"] is not None:
                m.estimated_minutes = int(mod_data["estimatedMinutes"])
            if "difficulty" in mod_data and mod_data["difficulty"] is not None:
                m.difficulty = mod_data["difficulty"]
            if "practiceGoal" in mod_data and mod_data["practiceGoal"] is not None:
                m.practice_goal = mod_data["practiceGoal"]
            if "completed" in mod_data and mod_data["completed"] is not None:
                m.completed = bool(mod_data["completed"])

    db.commit()
    db.refresh(plan)
    return {
        "id": plan.id,
        "planTitle": plan.plan_title,
        "topic": plan.topic,
        "summary": plan.summary,
        "totalDays": plan.total_days,
        "modules": [_serialize_module(m) for m in plan.modules],
    }


def delete_study_plan_record(plan_id: str, db: Session) -> Dict[str, str]:
    """Delete a student study plan."""
    plan = db.query(StudyPlan).filter(StudyPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study plan not found")
    title = plan.plan_title
    db.delete(plan)
    db.commit()
    return {"message": f"Study plan '{title}' deleted successfully."}
