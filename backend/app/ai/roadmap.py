import json
from typing import Optional, Dict, Any, List

try:
    from gemini_client import generate_response, clean_json_text
except ImportError:
    from .gemini_client import generate_response, clean_json_text


def generate_roadmap(
    topic: str,
    level: str = "Beginner",
    goal: Optional[str] = "Master core fundamentals and practical applications",
    daily_minutes: int = 30,
    total_days: int = 7
) -> Dict[str, Any]:
    """Generate a personalized learning curriculum calibrated to student's level and admin-configured parts/days."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"
    clean_goal = (goal or "Practical application and technical confidence").strip()
    mins = max(15, min(180, daily_minutes or 30))
    days_count = max(1, min(60, total_days or 7))

    if level == "Beginner":
        learning_approach = "Start with basic mental models, simple syntax, and guided examples."
    elif level == "Intermediate":
        learning_approach = "Focus on modular architecture, edge-case handling, and practical patterns."
    else:
        learning_approach = "Focus on advanced system architecture, profiling, and complex integration."

    prompt = f"""
    You are an expert personalized learning planner.

    Create a realistic {days_count}-day learning roadmap.

    Student details:
    Topic: {clean_topic}
    Current proficiency: {level}
    Learning goal: {clean_goal}
    Daily available time: {mins} minutes
    Total parts/days: {days_count}

    Learning approach:
    {learning_approach}

    Requirements:
    1. Create exactly {days_count} days of structured learning activities.
    2. Match the content strictly to the student's proficiency level ({level}).
    3. Keep daily tasks achievable within {mins} minutes.
    4. Progress smoothly from foundational mental models to hands-on practice and capstone synthesis.
    5. Each day must include:
       - "day": integer (1 to {days_count})
       - "focus": short milestone title
       - "task": specific actionable daily practice task
       - "key_concepts": list of 2-3 specific concepts covered
       - "estimated_minutes": integer (around {mins})

    Return ONLY valid JSON in this format:
    {{
        "roadmap": [
            {{
                "day": 1,
                "focus": "Topic name",
                "task": "Specific learning activity",
                "key_concepts": ["Concept 1", "Concept 2"],
                "estimated_minutes": {mins}
            }}
        ]
    }}
    """

    try:
        response = generate_response(prompt, json_mode=True)
        cleaned_json = clean_json_text(response)
        result = json.loads(cleaned_json)

        raw_roadmap = result.get("roadmap", [])
        if not raw_roadmap or len(raw_roadmap) < days_count:
            # If model returned fewer days, blend with fallback to guarantee complete roadmap
            fallback_map = get_fallback_roadmap(clean_topic, level, mins, days_count)
            roadmap = []
            for i in range(days_count):
                if i < len(raw_roadmap):
                    item = raw_roadmap[i]
                    roadmap.append(normalize_module(item, i + 1, clean_topic, level, mins))
                else:
                    roadmap.append(fallback_map[i])
        else:
            roadmap = [
                normalize_module(item, idx + 1, clean_topic, level, mins)
                for idx, item in enumerate(raw_roadmap[:days_count])
            ]

    except Exception as e:
        print("\nGemini is currently unavailable.")
        print(f"Generating a local roadmap instead (Reason: {e}).")
        roadmap = get_fallback_roadmap(clean_topic, level, mins, days_count)

    return {
        "topic": clean_topic,
        "level": level,
        "goal": clean_goal,
        "daily_study_time": mins,
        "learning_approach": learning_approach,
        "total_days": days_count,
        "roadmap": roadmap,
    }


def normalize_module(item: dict, day_num: int, topic: str, level: str, mins: int) -> dict:
    """Standardize module schema so it works seamlessly in both terminal CLI and Web App."""
    focus = item.get("focus") or item.get("title") or f"{topic} Milestone {day_num}"
    task = item.get("task") or item.get("practiceGoal") or item.get("practice_goal") or f"Study {focus}."
    concepts = item.get("key_concepts") or item.get("keyConcepts") or [focus, "Core Mechanics"]
    desc = item.get("description") or f"Learn core principles of {focus} and apply hands-on practice in {topic}."

    return {
        "day": day_num,
        "focus": focus,                                     # Compatible with main.py CLI
        "task": task,                                       # Compatible with main.py CLI
        "title": f"Day {day_num}: {focus}",                 # Compatible with LearnMate AI
        "description": desc,                               # Compatible with LearnMate AI
        "estimatedMinutes": item.get("estimated_minutes", mins),
        "difficulty": level,
        "keyConcepts": concepts,
        "practiceGoal": task,
        "completed": False,
    }


def get_fallback_roadmap(topic: str, level: str = "Beginner", mins: int = 30, days_count: int = 7) -> List[Dict[str, Any]]:
    """Generate dynamic N-day curriculum milestones for offline mode."""
    milestones_pool = [
        ("Mental Model & Architecture", f"Understand the core vocabulary and runtime mechanics of {topic}."),
        ("Essential Syntax & Building Blocks", "Master idioms, data types, and scoping rules with hands-on exercises."),
        ("State Management & Lifecycle Patterns", "Implement state transitions, error boundaries, and dynamic updates."),
        ("Modular Architecture & Clean Code", "Refactor routines to enforce separation of concerns and reusability."),
        ("Data Structures & Storage Patterns", "Organize, filter, and index collections for optimal access speed."),
        ("Performance Optimization & Scalability", "Audit bottlenecks, cache common computations, and profile runtime."),
        ("API Contracts & Client Integration", "Validate boundary inputs and orchestrate robust payload exchanges."),
        ("Defensive Security & Input Validation", "Prevent injections, sanitize inputs, and safeguard application boundaries."),
        ("Automated Testing & QA Verification", "Author comprehensive unit tests covering edge cases and regressions."),
        ("Capstone Synthesis & Mastery Assessment", "Synthesize all concepts learned into an end-to-end milestone submission."),
    ]

    roadmap = []
    for d in range(1, days_count + 1):
        if d == 1:
            stage, desc = milestones_pool[0]
        elif d == days_count:
            stage, desc = milestones_pool[-1]
        else:
            pool_idx = 1 + int(((d - 1) / max(1, days_count - 1)) * (len(milestones_pool) - 2))
            stage, desc = milestones_pool[min(pool_idx, len(milestones_pool) - 2)]

        item = {
            "focus": f"{topic} {stage}",
            "task": f"Complete hands-on milestone for {stage} ({mins} min).",
            "description": desc,
            "key_concepts": [stage, f"{topic} Mechanics"],
            "estimated_minutes": mins,
        }
        roadmap.append(normalize_module(item, d, topic, level, mins))

    return roadmap
