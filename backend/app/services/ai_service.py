"""Educational AI generation service for LearnMate AI.

Encapsulates personalized curriculum creation, adaptive tutor interaction,
practice quiz question generation, rubric-based answer evaluation, and tailored
learning recommendations.
"""

from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.student import Student
from app.models.quiz import QuizAttempt
from app.schemas.ai import (
    AITutorChatResponse,
    AIAnswerEvaluateResponse,
    AIRecommendationsResponse,
    RecommendationItem,
    AIExplanationResponse,
)
from app.schemas.quiz import QuizQuestionResponse

# Integrated AI components from app.ai
try:
    from app.ai.placement_quiz import generate_placement_quiz as ai_gen_placement_quiz
except Exception as e:
    print(f"[AIService] Warning importing placement_quiz: {e}")
    ai_gen_placement_quiz = None

try:
    from app.ai.level_evaluator import evaluate_level as ai_eval_level
except Exception as e:
    print(f"[AIService] Warning importing level_evaluator: {e}")
    ai_eval_level = None

try:
    from app.ai.practice_quiz import (
        generate_practice_quiz as ai_gen_practice_quiz,
        evaluate_practice_answers as ai_eval_practice_quiz,
    )
except Exception as e:
    print(f"[AIService] Warning importing practice_quiz: {e}")
    ai_gen_practice_quiz = None
    ai_eval_practice_quiz = None

try:
    from app.ai.roadmap import generate_roadmap as ai_gen_roadmap
except Exception as e:
    print(f"[AIService] Warning importing roadmap: {e}")
    ai_gen_roadmap = None

try:
    from app.ai.chatbot import ask_tutor_with_suggestions as ai_ask_tutor
except Exception as e:
    print(f"[AIService] Warning importing chatbot: {e}")
    ai_ask_tutor = None


def generate_study_plan_curriculum(
    topic: Optional[str],
    student_name: Optional[str],
    daily_minutes: Optional[int],
    level: Optional[str],
    weak_areas: Optional[List[str]],
    goal: Optional[str],
    total_days: Optional[int] = 7,
) -> Dict[str, Any]:
    """Generate a personalized study curriculum adapted to student's parameters and admin-configured parts/days."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"
    name = student_name or "Learner"
    mins = max(15, min(180, daily_minutes or 30))
    lvl = level or "Beginner"
    weak_focus = weak_areas[0] if weak_areas else "Core Architecture"
    days_count = max(1, min(60, total_days or 7))

    # 1. Try AI-driven roadmap generation
    if ai_gen_roadmap:
        try:
            ai_plan = ai_gen_roadmap(target_topic=clean_topic, student_level=lvl, total_days=days_count)
            if ai_plan and isinstance(ai_plan, dict) and "modules" in ai_plan and len(ai_plan["modules"]) > 0:
                ai_plan["summary"] = (
                    f"Personalized {days_count}-part curriculum calibrated for {name} ({lvl} level) "
                    f"in {clean_topic}. Target pace: {mins} min/day."
                )
                return ai_plan
        except Exception as e:
            print(f"[AIService] Note on AI roadmap generation fallback: {e}")

    # Pedagogical milestone templates for dynamic progression
    curriculum_milestones = [
        {
            "stage": "Mental Model & System Architecture",
            "desc": f"Understand foundational terminology, data flow, and runtime mechanics of {clean_topic}. Establish your workspace and baseline setup.",
            "concepts": ["Foundational Vocabulary", "System Architecture", "Environment Setup"],
            "goal": f"Configure your development environment and run a baseline hello-world application in {clean_topic}."
        },
        {
            "stage": "Essential Syntax & Core Building Blocks",
            "desc": f"Master idioms, scoping rules, and variable lifecycles in {clean_topic}. Understand how core components interact.",
            "concepts": ["Data Types & Scoping", "Control Structures", "Functional Patterns"],
            "goal": "Solve targeted practice exercises verifying scope management and control logic."
        },
        {
            "stage": "Asynchronous Operations & State Lifecycles",
            "desc": f"Learn clean handling of network calls, state mutations, and concurrency in {clean_topic} without race conditions.",
            "concepts": ["Async / Await Patterns", "Lifecycle Hooks", "State Mutability"],
            "goal": "Implement asynchronous data fetching with structured loading states and error boundaries."
        },
        {
            "stage": f"Targeted Reinforcement & Pitfalls ({weak_focus})",
            "desc": f"Focus specifically on {weak_focus} and address common anti-patterns identified in diagnostics.",
            "concepts": [weak_focus, "Edge Case Handling", "Defensive Validation"],
            "goal": "Refactor a legacy snippet to eliminate latent bugs and enforce boundary validation."
        },
        {
            "stage": "Modular Architecture & Separation of Concerns",
            "desc": f"Apply modular abstractions and design patterns to keep {clean_topic} solutions clean and extensible.",
            "concepts": ["Modular Architecture", "Abstraction Layers", "Reusability"],
            "goal": "Decompose a monolithic routine into modular, testable standalone components."
        },
        {
            "stage": "Data Structures, Collections & Storage Patterns",
            "desc": f"Organize, filter, and transform complex collections efficiently. Choose optimal data structures for access speed.",
            "concepts": ["Collection Traversal", "In-Memory Caching", "Data Serialization"],
            "goal": "Design a typed data store with indexed lookups and transformation utilities."
        },
        {
            "stage": "Performance Profiling & Scalability",
            "desc": f"Identify runtime bottlenecks, memory overhead, and costly computations. Apply optimization best practices.",
            "concepts": ["Profiling & Benchmarks", "Memoization & Caching", "Resource Cleanup"],
            "goal": "Audit sample workloads in {clean_topic} and optimize performance metrics by at least 25%."
        },
        {
            "stage": "API Design, Contracts & Client Integration",
            "desc": f"Build robust interface contracts, validate payloads, and coordinate data exchange between services.",
            "concepts": ["Schema Validation", "API Contracts", "Payload Normalization"],
            "goal": "Implement end-to-end request/response pipelines with schema validation."
        },
        {
            "stage": "Error Resilience, Logging & Telemetry",
            "desc": f"Structure centralized error handlers, telemetry alerts, and diagnostic logging for production visibility.",
            "concepts": ["Structured Logging", "Failure Recovery", "Telemetry Metrics"],
            "goal": "Implement graceful error degradation with fallback mechanisms and event logging."
        },
        {
            "stage": "Security Practices & Defensive Validation",
            "desc": f"Prevent injection vulnerabilities, secure credentials, and sanitize inputs across all entry points.",
            "concepts": ["Input Sanitization", "Credential Security", "Defensive Validation"],
            "goal": "Conduct a security audit on sample input handlers and patch boundary vulnerabilities."
        },
        {
            "stage": "Unit Testing & Automated Quality Assurance",
            "desc": f"Write comprehensive unit and integration test suites covering happy paths, edge cases, and failures.",
            "concepts": ["Test Assertions", "Mocking & Stubs", "Code Coverage"],
            "goal": "Achieve 90%+ branch test coverage on core business logic modules."
        },
        {
            "stage": "Integration Workflows & CI/CD Pipelines",
            "desc": f"Package, lint, build, and deploy components consistently through automated pipeline workflows.",
            "concepts": ["Build Automation", "Continuous Integration", "Artifact Packaging"],
            "goal": "Configure an automated build check that verifies linting, type safety, and test suites."
        },
        {
            "stage": "Advanced Patterns & Domain-Specific Deep Dive",
            "desc": f"Explore advanced paradigms and idiomatic conventions used by seasoned senior engineers in {clean_topic}.",
            "concepts": ["Advanced Idioms", "Design Patterns", "Domain Modeling"],
            "goal": "Author an advanced module utilizing reactive or meta-programming capabilities."
        },
        {
            "stage": "Capstone Synthesis & Mastery Assessment",
            "desc": f"Synthesize all concepts learned across the curriculum into an end-to-end milestone. Review key takeaways and verify fluency.",
            "concepts": ["End-to-End Integration", "Production Readiness", "Comprehensive Mastery"],
            "goal": "Publish your final capstone project and verify flawless pass rates on all milestone checks."
        },
    ]

    modules = []
    for day_i in range(1, days_count + 1):
        if day_i == 1:
            template = curriculum_milestones[0]
        elif day_i == days_count:
            template = curriculum_milestones[-1]
        else:
            # Distribute intermediate days across milestone pool
            pool_len = len(curriculum_milestones) - 2
            pool_index = 1 + int(((day_i - 1) / max(1, days_count - 1)) * pool_len)
            template = curriculum_milestones[min(pool_index, len(curriculum_milestones) - 2)]

        modules.append({
            "day": day_i,
            "title": f"Day {day_i}: {template['stage']}",
            "description": template['desc'],
            "estimatedMinutes": mins + (10 if day_i == days_count else 0),
            "difficulty": lvl,
            "keyConcepts": template['concepts'],
            "practiceGoal": template['goal'],
            "completed": False,
        })

    return {
        "planTitle": f"{days_count}-Day {lvl} Mastery Track: {clean_topic}",
        "summary": f"Personalized {days_count}-part curriculum designed for {name} to master {clean_topic} with a target of {mins} minutes/day, focusing on {goal or 'practical application and technical confidence'}.",
        "totalDays": days_count,
        "modules": modules,
    }


def generate_tutor_reply(
    student_name: Optional[str],
    topic: Optional[str],
    goal: Optional[str],
    level: Optional[str],
    module_title: Optional[str],
    message: str,
    history: Optional[List[Any]] = None,
) -> AITutorChatResponse:
    """Intelligent real-time tutor chat response generator powered by Gemini or Groq."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"

    if not ai_ask_tutor:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI Tutor service module is not loaded. Please verify backend AI dependencies."
        )

    try:
        formatted_history = []
        if history:
            for item in history:
                if isinstance(item, dict):
                    formatted_history.append(item)
                elif hasattr(item, "role") and hasattr(item, "content"):
                    formatted_history.append({"role": item.role, "content": item.content})

        ai_res = ai_ask_tutor(
            topic=clean_topic,
            level=level or "Beginner",
            question=message,
            chat_history=formatted_history,
            student_name=student_name,
            module_title=module_title,
        )
        if ai_res and isinstance(ai_res, dict) and ai_res.get("reply"):
            return AITutorChatResponse(
                reply=ai_res["reply"],
                suggested_questions=ai_res.get("suggested_questions", []),
            )
        raise RuntimeError("AI model returned an empty response.")
    except Exception as e:
        print(f"[AIService] AI Tutor error: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"AI Tutor is currently unavailable ({str(e)}). Please verify your GEMINI_API_KEY or GROQ_API_KEY in backend/.env."
        )


def generate_ai_practice_quiz_data(
    topic: Optional[str],
    level: Optional[str],
    focus_module: Optional[str],
    question_count: Optional[int],
) -> Dict[str, Any]:
    """Dynamically generate topic-focused practice quiz questions via live AI (Gemini or Groq)."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"
    lvl = level or "Beginner"
    focus = focus_module or clean_topic
    target_count = max(1, min(15, question_count or 5))

    if not ai_gen_practice_quiz:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI Practice Quiz generation module is not available. Please verify backend dependencies."
        )

    try:
        ai_questions = ai_gen_practice_quiz(
            topic=clean_topic,
            level=lvl,
            number_of_questions=target_count,
            focus_module=focus,
        )
        if ai_questions and len(ai_questions) > 0:
            resp_questions = []
            for idx, q in enumerate(ai_questions):
                opts = q.get("options_list") or (
                    list(q["options"].values()) if isinstance(q.get("options"), dict) else q.get("options", [])
                )
                resp_questions.append(
                    QuizQuestionResponse(
                        id=q.get("id") or f"ai-pq-{idx+1}",
                        question=q["question"],
                        options=opts,
                        correct_index=q.get("correct_index", 0),
                        difficulty=q.get("difficulty", lvl),
                        explanation=q.get("explanation", f"Key concept in {clean_topic}."),
                        concept_tag=q.get("concept_tag", f"{clean_topic} Concept"),
                    )
                )
            return {
                "quizTitle": f"{focus} Practice Quiz",
                "topic": clean_topic,
                "difficulty": lvl,
                "questions": resp_questions,
            }
        raise RuntimeError("AI model did not return any practice questions.")
    except Exception as e:
        print(f"[AIService] AI practice quiz generation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"AI Practice Quiz generation is currently unavailable ({str(e)}). Please verify your GEMINI_API_KEY or GROQ_API_KEY in backend/.env."
        )


def generate_ai_placement_quiz_data(
    topic: Optional[str] = "Computer Science",
    question_count: int = 5,
) -> Dict[str, Any]:
    """Dynamically generate diagnostic placement quiz questions via live AI (Gemini or Groq)."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"
    target_count = max(1, min(10, question_count or 5))

    if not ai_gen_placement_quiz:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI Placement Quiz generation module is not available. Please verify backend dependencies."
        )

    try:
        ai_questions = ai_gen_placement_quiz(clean_topic, number_of_questions=target_count)
        if ai_questions and len(ai_questions) > 0:
            resp_questions = []
            for idx, q in enumerate(ai_questions):
                opts = q.get("options_list") or (
                    list(q["options"].values()) if isinstance(q.get("options"), dict) else q.get("options", [])
                )
                resp_questions.append(
                    QuizQuestionResponse(
                        id=q.get("id") or f"pl-q-{idx+1}",
                        question=q["question"],
                        options=opts,
                        correct_index=q.get("correct_index", 0),
                        difficulty=q.get("difficulty", "Intermediate"),
                        explanation=q.get("explanation", f"Core diagnostic concept for {clean_topic}."),
                        concept_tag=q.get("concept_tag", f"{clean_topic} Milestone"),
                    )
                )
            return {
                "quizTitle": f"{clean_topic} Diagnostic Placement Assessment",
                "topic": clean_topic,
                "difficulty": "All Levels",
                "questions": resp_questions,
            }
        raise RuntimeError("AI model did not return diagnostic placement questions.")
    except Exception as e:
        print(f"[AIService] AI placement quiz generation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"AI Placement Assessment generation is currently unavailable ({str(e)}). Please verify your GEMINI_API_KEY or GROQ_API_KEY in backend/.env."
        )


def evaluate_student_answer(student_answer: str) -> AIAnswerEvaluateResponse:
    """Evaluate open-ended student answers using keyword rubrics and concept analysis."""
    answer_text = student_answer.strip()
    words = [w.lower() for w in answer_text.split() if len(w) > 3]

    keywords = ["interface", "module", "pure", "state", "cache", "async", "error", "test", "contract", "optimize"]
    matched = [k for k in keywords if k in answer_text.lower()]

    length_score = min(40, len(words) * 3)
    keyword_score = min(50, len(matched) * 15)
    total_score = min(100, max(25, length_score + keyword_score))

    is_correct = total_score >= 60

    if is_correct:
        feedback = f"Great explanation! You accurately touched upon key concepts ({', '.join(matched) if matched else 'core principles'}) and demonstrated clear technical comprehension."
        strengths = [
            "Clear technical vocabulary and conceptual articulation",
            "Solid alignment with industry best practices",
            "Good structure and logical flow",
        ]
        improvements = [
            "Consider including a concrete code example to strengthen your answer",
            "Discuss edge-case considerations or potential trade-offs",
        ]
    else:
        feedback = "Good attempt! To achieve full mastery, expand on architectural trade-offs, state management, and defensive error handling."
        strengths = ["Demonstrated initial understanding of the question premise"]
        improvements = [
            "Elaborate on specific mechanisms rather than general statements",
            "Incorporate key principles like immutability, loose coupling, and error boundaries",
        ]

    return AIAnswerEvaluateResponse(
        score=total_score,
        is_correct=is_correct,
        feedback=feedback,
        key_strengths=strengths,
        areas_for_improvement=improvements,
    )


def build_ai_recommendations(student: Optional[Student], db: Session) -> AIRecommendationsResponse:
    """Generate personalized learning recommendations based on quiz scores and weak areas."""
    topic = student.topic if student else "Web Development"
    level = student.level if student else "Beginner"

    weak_areas = []
    if student:
        recent_attempt = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.student_id == student.id)
            .order_by(QuizAttempt.completed_at.desc())
            .first()
        )
        if recent_attempt and recent_attempt.weak_areas:
            weak_areas = recent_attempt.weak_areas

    recs = [
        RecommendationItem(
            topic=f"{topic}: {weak_areas[0]}" if weak_areas else f"{topic}: State & Architecture",
            reason=f"Identified as a growth opportunity based on your recent assessment results in {topic}.",
            difficulty=level,
            suggested_actions=[
                "Complete targeted practice quiz",
                "Review the module code examples",
                "Ask AI Tutor for an in-depth breakdown",
            ],
        ),
        RecommendationItem(
            topic=f"{topic}: Defensive Programming & Error Boundaries",
            reason="Essential milestone for building production-grade resilient systems.",
            difficulty=level,
            suggested_actions=[
                "Study structured error handling patterns",
                "Practice writing try/catch and async boundaries",
            ],
        ),
        RecommendationItem(
            topic=f"{topic}: Performance Profiling & Scaling",
            reason="Elevate your skills from intermediate to advanced software engineering.",
            difficulty="Advanced",
            suggested_actions=[
                "Analyze runtime bottlenecks",
                "Implement caching and memoization",
            ],
        ),
    ]

    return AIRecommendationsResponse(recommendations=recs)


def generate_concept_explanation(topic: str, concept: str) -> AIExplanationResponse:
    """Provide structured educational explanation for a concept or topic."""
    return AIExplanationResponse(
        topic=topic,
        concept=concept,
        explanation=f"In {topic}, **{concept}** refers to an essential principle that governs how data and logic interact predictably.",
        key_points=[
            f"Establishes clear boundaries and contracts within {topic}",
            "Minimizes unintended side effects and reduces runtime bugs",
            "Improves unit testability and code maintainability",
        ],
        code_example=f"""// Example demonstrating {concept} in {topic}
function executeWithGuard<T>(action: () => T, fallback: T): T {{
  try {{
    return action();
  }} catch (error) {{
    console.warn("Caught error during {concept}:", error);
    return fallback;
  }}
}}
""",
        common_mistakes=[
            f"Skipping input validation when initializing {concept}",
            "Relying on implicit global state instead of explicit parameters",
            "Neglecting error recovery mechanisms",
        ],
    )
