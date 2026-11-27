from datetime import datetime
from typing import List, Optional, Tuple, Dict, Any, Union
import uuid
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.quiz import Quiz, QuizQuestion, PlacementResult, QuizAttempt, Topic, Lesson
from app.models.student import Student
from app.models.progress import ActivityLog
from app.schemas.quiz import (
    QuizQuestionResponse,
    PlacementSubmitRequest,
    PlacementResultResponse,
    QuizCreate,
    QuizAttemptResponse,
    QuizAttemptSaveRequest,
)
from app.services import ai_service


def get_predefined_placement_questions(db: Session, topic: str = "Computer Science") -> List[QuizQuestion]:
    """Retrieve placement questions from database or generate them dynamically via AI if not found."""
    clean_topic = topic.strip() or "Computer Science"

    # Query database for existing placement questions for this topic
    questions = db.query(QuizQuestion).filter(
        QuizQuestion.is_placement == True,
        QuizQuestion.topic.ilike(f"%{clean_topic}%")
    ).all()

    if questions and len(questions) >= 5:
        return questions

    # Generate dynamic questions using AI service
    ai_data = ai_service.generate_ai_placement_quiz_data(topic=clean_topic, question_count=5)
    generated_questions = []

    for item in ai_data.get("questions", []):
        q_obj = QuizQuestion(
            id=f"plq-{uuid.uuid4().hex[:8]}",
            quiz_id=None,
            topic=clean_topic,
            question=item.question,
            options=item.options,
            correct_index=item.correct_index,
            difficulty=item.difficulty or "Intermediate",
            explanation=item.explanation,
            concept_tag=item.concept_tag,
            is_placement=True
        )
        db.add(q_obj)
        generated_questions.append(q_obj)

    db.commit()
    return generated_questions


def evaluate_placement(db: Session, student: Student, request: PlacementSubmitRequest) -> PlacementResult:
    """
    Evaluate diagnostic placement assessment and store comprehensive question-by-question audit:
    - Stores every question asked, student's chosen answer, correct answer, and explanation.
    - Calibrates student level:
      Score 0–40%   -> Beginner
      Score 41–70%  -> Intermediate
      Score 71–100% -> Advanced
    """
    clean_topic = request.topic or student.topic or "Computer Science"

    # 1. Determine questions pool: frontend-passed or DB/AI-generated
    raw_questions: List[Dict[str, Any]] = []
    if request.questions and len(request.questions) > 0:
        for q in request.questions:
            opts = q.get("options") or q.get("options_list") or []
            if isinstance(opts, dict):
                opts = list(opts.values())
            raw_questions.append({
                "id": q.get("id") or f"pl-{uuid.uuid4().hex[:6]}",
                "question": q.get("question", ""),
                "options": opts,
                "correct_index": q.get("correct_index", q.get("correctIndex", 0)),
                "difficulty": q.get("difficulty", "Intermediate"),
                "explanation": q.get("explanation", f"Core concept in {clean_topic}."),
                "concept_tag": q.get("concept_tag") or q.get("conceptTag") or "Fundamentals",
            })
    else:
        db_questions = get_predefined_placement_questions(db, clean_topic)
        for q in db_questions:
            raw_questions.append({
                "id": q.id,
                "question": q.question,
                "options": q.options if isinstance(q.options, list) else list(q.options.values()),
                "correct_index": q.correct_index,
                "difficulty": q.difficulty,
                "explanation": q.explanation,
                "concept_tag": q.concept_tag,
            })

    # 2. Extract submitted answers
    submitted_indices: List[int] = []
    if request.selected_answers is not None:
        submitted_indices = list(request.selected_answers)
    elif request.answers:
        # map answers by question_id or ordered list
        ans_map = {}
        for idx, item in enumerate(request.answers):
            if isinstance(item, int):
                submitted_indices.append(item)
            elif isinstance(item, dict):
                qid = item.get("question_id") or item.get("questionId")
                s_idx = item.get("selected_index", item.get("selectedIndex", -1))
                if qid:
                    ans_map[qid] = s_idx
                else:
                    submitted_indices.append(s_idx)
            elif hasattr(item, "selected_index"):
                qid = getattr(item, "question_id", None)
                s_idx = getattr(item, "selected_index", -1)
                if qid:
                    ans_map[qid] = s_idx
                else:
                    submitted_indices.append(s_idx)

        if ans_map:
            submitted_indices = [ans_map.get(q["id"], -1) for q in raw_questions]

    # Pad if answers count doesn't match questions
    while len(submitted_indices) < len(raw_questions):
        submitted_indices.append(-1)

    # 3. Evaluate each question and build audit review breakdown
    score = 0
    total = len(raw_questions) or 1
    weak_areas = []
    strong_areas = []
    review_breakdown = []

    for i, q in enumerate(raw_questions):
        user_choice = submitted_indices[i] if i < len(submitted_indices) else -1
        correct_idx = q["correct_index"]
        opts = q["options"]

        student_choice_text = opts[user_choice] if 0 <= user_choice < len(opts) else "No answer"
        correct_choice_text = opts[correct_idx] if 0 <= correct_idx < len(opts) else "Unknown"
        is_correct = (user_choice == correct_idx)

        if is_correct:
            score += 1
            if q["concept_tag"] not in strong_areas:
                strong_areas.append(q["concept_tag"])
        else:
            if q["concept_tag"] not in weak_areas:
                weak_areas.append(q["concept_tag"])

        review_breakdown.append({
            "question_id": q["id"],
            "question": q["question"],
            "options": opts,
            "student_answer_index": user_choice,
            "student_answer_text": student_choice_text,
            "correct_answer_index": correct_idx,
            "correct_answer_text": correct_choice_text,
            "is_correct": is_correct,
            "explanation": q["explanation"],
            "concept_tag": q["concept_tag"],
        })

    # Allow frontend pre-calculated score/level if provided accurately
    if request.score is not None and request.total is not None and request.total > 0:
        score = request.score
        total = request.total
        percentage = round((score / total) * 100, 1)
    else:
        percentage = round((score / total) * 100, 1)

    if request.assigned_level:
        assigned_level = request.assigned_level
    elif percentage <= 40.0:
        assigned_level = "Beginner"
    elif percentage <= 70.0:
        assigned_level = "Intermediate"
    else:
        assigned_level = "Advanced"

    summary = (
        request.summary
        or f"Scored {score}/{total} ({percentage}%). Assigned proficiency tier: {assigned_level}."
    )

    # Update student profile level
    student.level = assigned_level
    student.topic = clean_topic

    # Save PlacementResult with full audit trails
    result = PlacementResult(
        student_id=student.id,
        quiz_title=f"{clean_topic} Diagnostic Placement Assessment",
        topic=clean_topic,
        score=score,
        total=total,
        percentage=percentage,
        assigned_level=assigned_level,
        summary=summary,
        weak_areas=weak_areas,
        strong_areas=strong_areas,
        questions_data=raw_questions,
        submitted_answers=submitted_indices,
        review_breakdown=review_breakdown,
        completed_at=datetime.utcnow()
    )
    db.add(result)

    # Log student activity
    today_iso = datetime.utcnow().strftime("%Y-%m-%d")
    activity = ActivityLog(
        student_id=student.id,
        date_iso=today_iso,
        timestamp=datetime.utcnow(),
        type="placement",
        title=f"Completed {clean_topic} Placement Assessment",
        detail=f"Scored {score}/{total} ({percentage}%) - Assigned Level: {assigned_level}",
        minutes=15,
        score_percentage=percentage
    )
    db.add(activity)

    db.commit()
    db.refresh(result)
    db.refresh(student)
    return result


def get_student_placement_result(db: Session, student_id: str) -> Optional[PlacementResult]:
    return (
        db.query(PlacementResult)
        .filter(PlacementResult.student_id == student_id)
        .order_by(PlacementResult.completed_at.desc())
        .first()
    )


def get_quizzes_list(db: Session, topic: Optional[str] = None, difficulty: Optional[str] = None) -> List[Quiz]:
    query = db.query(Quiz)
    if topic:
        query = query.filter(Quiz.topic.ilike(f"%{topic}%"))
    if difficulty:
        query = query.filter(Quiz.difficulty.ilike(difficulty))
    return query.all()


def get_quiz_by_id(db: Session, quiz_id: str) -> Optional[Quiz]:
    return db.query(Quiz).filter(Quiz.id == quiz_id).first()


def create_new_quiz(db: Session, quiz_data: QuizCreate) -> Quiz:
    quiz_id = f"quiz-{uuid.uuid4().hex[:8]}"
    quiz = Quiz(
        id=quiz_id,
        title=quiz_data.title,
        topic=quiz_data.topic,
        difficulty=quiz_data.difficulty or "Beginner",
        total_questions=len(quiz_data.questions),
        created_at=datetime.utcnow()
    )
    db.add(quiz)
    db.flush()

    for i, item in enumerate(quiz_data.questions):
        question_id = f"{quiz.id}-q{i+1}"
        q = QuizQuestion(
            id=question_id,
            quiz_id=quiz.id,
            topic=quiz_data.topic,
            question=item.question,
            options=item.options,
            correct_index=item.correct_index,
            difficulty=item.difficulty or quiz.difficulty,
            explanation=item.explanation,
            concept_tag=item.concept_tag,
            is_placement=item.is_placement or False
        )
        db.add(q)

    db.commit()
    db.refresh(quiz)
    return quiz


def evaluate_quiz_submission(
    db: Session,
    student: Student,
    quiz_id: str,
    submitted_answers: List[Any]
) -> QuizAttempt:
    quiz = get_quiz_by_id(db, quiz_id)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    # Order questions deterministically
    questions = db.query(QuizQuestion).filter(QuizQuestion.quiz_id == quiz.id).order_by(QuizQuestion.id.asc()).all()
    if not questions:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No questions configured for this quiz")

    score = 0
    total = len(questions)
    weak_areas = []
    strong_areas = []
    selected_indices: List[int] = []

    # Map answers by question_id or by index
    answers_by_qid: Dict[str, int] = {}
    answers_by_idx: Dict[int, int] = {}

    for idx, item in enumerate(submitted_answers):
        if isinstance(item, int):
            answers_by_idx[idx] = item
        elif isinstance(item, dict):
            qid = item.get("questionId") or item.get("question_id")
            val = item.get("selectedIndex", item.get("selected_index", -1))
            if qid:
                answers_by_qid[qid] = val
            else:
                answers_by_idx[idx] = val
        elif hasattr(item, "selected_index"):
            qid = getattr(item, "question_id", None)
            val = getattr(item, "selected_index", -1)
            if qid:
                answers_by_qid[qid] = val
            else:
                answers_by_idx[idx] = val

    review_breakdown = []
    questions_data = []

    for i, q in enumerate(questions):
        if q.id in answers_by_qid:
            user_choice = answers_by_qid[q.id]
        elif i in answers_by_idx:
            user_choice = answers_by_idx[i]
        else:
            user_choice = -1

        selected_indices.append(user_choice)
        opts = q.options if isinstance(q.options, list) else list(q.options.values())
        student_choice_text = opts[user_choice] if 0 <= user_choice < len(opts) else "No answer"
        correct_choice_text = opts[q.correct_index] if 0 <= q.correct_index < len(opts) else "Unknown"
        is_correct = (user_choice == q.correct_index)

        if is_correct:
            score += 1
            if q.concept_tag and q.concept_tag not in strong_areas:
                strong_areas.append(q.concept_tag)
        else:
            if q.concept_tag and q.concept_tag not in weak_areas:
                weak_areas.append(q.concept_tag)

        review_breakdown.append({
            "question_id": q.id,
            "question": q.question,
            "options": opts,
            "student_answer_index": user_choice,
            "student_answer_text": student_choice_text,
            "correct_answer_index": q.correct_index,
            "correct_answer_text": correct_choice_text,
            "is_correct": is_correct,
            "explanation": q.explanation,
            "concept_tag": q.concept_tag,
        })
        questions_data.append({
            "id": q.id,
            "question": q.question,
            "options": opts,
            "correct_index": q.correct_index,
            "explanation": q.explanation,
            "concept_tag": q.concept_tag,
        })

    percentage = round((score / total) * 100, 1)

    attempt = QuizAttempt(
        student_id=student.id,
        quiz_id=quiz.id,
        quiz_title=quiz.title,
        quiz_type="practice",
        topic=quiz.topic,
        difficulty=quiz.difficulty,
        score=score,
        total=total,
        percentage=percentage,
        weak_areas=weak_areas,
        strong_areas=strong_areas,
        selected_answers=selected_indices,
        questions_data=questions_data,
        review_breakdown=review_breakdown,
        completed_at=datetime.utcnow()
    )
    db.add(attempt)

    # Add activity log
    today_iso = datetime.utcnow().strftime("%Y-%m-%d")
    activity = ActivityLog(
        student_id=student.id,
        date_iso=today_iso,
        timestamp=datetime.utcnow(),
        type="quiz",
        title=f"Completed {quiz.title}",
        detail=f"Scored {score}/{total} ({percentage}%)",
        minutes=10,
        score_percentage=percentage
    )
    db.add(activity)

    db.commit()
    db.refresh(attempt)
    return attempt


def save_practice_quiz_attempt(
    db: Session,
    student: Student,
    data: QuizAttemptSaveRequest,
) -> QuizAttempt:
    """Save a student's practice quiz attempt with full question and answer audit breakdown."""
    score = 0
    total = len(data.questions) or 1
    weak_areas = []
    strong_areas = []
    review_breakdown = []
    normalized_questions = []

    for i, q in enumerate(data.questions):
        opts = q.get("options") or q.get("options_list") or []
        if isinstance(opts, dict):
            opts = list(opts.values())

        user_choice = data.selected_answers[i] if i < len(data.selected_answers) else -1
        correct_idx = q.get("correct_index", q.get("correctIndex", 0))

        student_choice_text = opts[user_choice] if 0 <= user_choice < len(opts) else "No answer"
        correct_choice_text = opts[correct_idx] if 0 <= correct_idx < len(opts) else "Unknown"
        is_correct = (user_choice == correct_idx)

        c_tag = q.get("concept_tag") or q.get("conceptTag") or "Fundamentals"

        if is_correct:
            score += 1
            if c_tag not in strong_areas:
                strong_areas.append(c_tag)
        else:
            if c_tag not in weak_areas:
                weak_areas.append(c_tag)

        review_breakdown.append({
            "question_id": q.get("id") or f"pq-{uuid.uuid4().hex[:6]}",
            "question": q.get("question", ""),
            "options": opts,
            "student_answer_index": user_choice,
            "student_answer_text": student_choice_text,
            "correct_answer_index": correct_idx,
            "correct_answer_text": correct_choice_text,
            "is_correct": is_correct,
            "explanation": q.get("explanation", ""),
            "concept_tag": c_tag,
        })

        normalized_questions.append({
            "id": q.get("id") or f"pq-{uuid.uuid4().hex[:6]}",
            "question": q.get("question", ""),
            "options": opts,
            "correct_index": correct_idx,
            "difficulty": q.get("difficulty", data.difficulty or "Beginner"),
            "explanation": q.get("explanation", ""),
            "concept_tag": c_tag,
        })

    # Allow explicit override from frontend if already calculated
    if data.score is not None and data.total is not None and data.total > 0:
        score = data.score
        total = data.total
        percentage = round((score / total) * 100, 1)
    else:
        percentage = round((score / total) * 100, 1)

    if data.weak_areas:
        weak_areas = data.weak_areas
    if data.strong_areas:
        strong_areas = data.strong_areas

    attempt = QuizAttempt(
        student_id=student.id,
        quiz_id=None,
        quiz_title=data.quiz_title,
        quiz_type=data.quiz_type or "practice",
        topic=data.topic,
        difficulty=data.difficulty or "Beginner",
        score=score,
        total=total,
        percentage=percentage,
        weak_areas=weak_areas,
        strong_areas=strong_areas,
        selected_answers=data.selected_answers,
        questions_data=normalized_questions,
        review_breakdown=review_breakdown,
        module_day=data.module_day,
        completed_at=datetime.utcnow(),
    )
    db.add(attempt)

    # Activity log
    today_iso = datetime.utcnow().strftime("%Y-%m-%d")
    activity = ActivityLog(
        student_id=student.id,
        date_iso=today_iso,
        timestamp=datetime.utcnow(),
        type="quiz",
        title=f"Completed {data.quiz_title}",
        detail=f"Scored {score}/{total} ({percentage}%)",
        minutes=10,
        score_percentage=percentage,
    )
    db.add(activity)

    db.commit()
    db.refresh(attempt)
    return attempt


def get_student_quiz_attempts(db: Session, student_id: str) -> List[QuizAttempt]:
    return (
        db.query(QuizAttempt)
        .filter(QuizAttempt.student_id == student_id)
        .order_by(QuizAttempt.completed_at.desc())
        .all()
    )
