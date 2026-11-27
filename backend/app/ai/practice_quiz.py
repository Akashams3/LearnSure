import json
import uuid
from typing import List, Dict, Any, Union, Optional

try:
    from gemini_client import generate_response, clean_json_text
except ImportError:
    from .gemini_client import generate_response, clean_json_text


def normalize_practice_question(q: dict, index: int, topic: str, level: str) -> dict:
    """Ensure practice questions have both dict and list options, plus index and letter answers."""
    letters = ["A", "B", "C", "D"]
    options_raw = q.get("options", {})

    if isinstance(options_raw, list):
        options_dict = {letters[i]: str(opt) for i, opt in enumerate(options_raw[:4])}
        options_list = [str(opt) for opt in options_raw[:4]]
    elif isinstance(options_raw, dict):
        options_dict = {k.upper(): str(v) for k, v in options_raw.items() if k.upper() in letters}
        options_list = [options_dict.get(letter, "") for letter in letters]
    else:
        options_dict = {"A": "Option 1", "B": "Option 2", "C": "Option 3", "D": "Option 4"}
        options_list = list(options_dict.values())

    correct_raw = str(q.get("correct_answer", q.get("correctIndex", "A"))).strip()
    if correct_raw.isdigit() and 0 <= int(correct_raw) < len(letters):
        correct_index = int(correct_raw)
        correct_answer = letters[correct_index]
    elif correct_raw.upper() in letters:
        correct_answer = correct_raw.upper()
        correct_index = letters.index(correct_answer)
    else:
        correct_answer = "A"
        correct_index = 0

    return {
        "id": q.get("id") or f"pr-q-{uuid.uuid4().hex[:6]}",
        "question": q.get("question", f"Question on {topic}"),
        "options": options_dict,            # Dict for CLI: {"A": ..., "B": ...}
        "options_list": options_list,        # List for React Web: ["...", "..."]
        "correct_answer": correct_answer,    # Letter: "A".."D"
        "correct_index": correct_index,      # Index: 0..3
        "difficulty": q.get("difficulty", level),
        "explanation": q.get("explanation", f"Practical application in {topic}."),
        "concept_tag": q.get("concept_tag") or f"{topic} Core Concept",
    }


def generate_practice_quiz(
    topic: str,
    level: str = "Beginner",
    number_of_questions: int = 5,
    focus_module: Optional[str] = None
):
    """Generate targeted practice questions with difficulty calibrated to student level."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"
    target_count = max(1, min(15, number_of_questions or 5))
    focus_desc = f" Specifically focus on: {focus_module}." if focus_module else ""

    prompt = f"""
    You are an expert technical instructor.
    Generate {target_count} multiple-choice questions about {clean_topic}.{focus_desc}

    Student's proficiency level: {level}

    Requirements:
    1. Match difficulty strictly to the student's level ({level}).
    2. Each question must have exactly four options: "A", "B", "C", and "D".
    3. Include exactly one correct answer ("A", "B", "C", or "D").
    4. Provide a clear, educational explanation.
    5. Include a "concept_tag" classifying the skill tested.

    Return ONLY valid JSON in this format:
    {{
        "questions": [
            {{
                "question": "Question text",
                "options": {{
                    "A": "Option 1",
                    "B": "Option 2",
                    "C": "Option 3",
                    "D": "Option 4"
                }},
                "correct_answer": "A",
                "explanation": "Clear explanation",
                "concept_tag": "Skill Area"
            }}
        ]
    }}
    """

    try:
        response = generate_response(prompt, json_mode=True)
        cleaned_json = clean_json_text(response)
        data = json.loads(cleaned_json)

        raw_questions = data.get("questions", [])
        if not raw_questions:
            raise ValueError("No questions returned in JSON payload.")

        return [
            normalize_practice_question(q, idx, clean_topic, level)
            for idx, q in enumerate(raw_questions[:target_count])
        ]

    except Exception as e:
        raise RuntimeError(f"Live practice quiz generation failed: {e}")


def get_fallback_practice_questions(topic: str, level: str = "Beginner", count: int = 5):
    """Full offline fallback question set."""
    raw_bank = [
        {
            "question": f"Which of the following is considered a core building block in {topic}?",
            "options": {
                "A": "Variables and state containers that store and manage execution data",
                "B": "Display refresh frequencies on user monitors",
                "C": "Operating system desktop wallpapers",
                "D": "External hardware chassis screws",
            },
            "correct_answer": "A",
            "explanation": "Variables and state management form the primary building blocks of software solutions.",
            "concept_tag": "Core Building Blocks",
        },
        {
            "question": f"When passing data between routines in {topic}, why is immutability recommended?",
            "options": {
                "A": "It enables deterministic tracking of state transitions and prevents side effects",
                "B": "It bypasses CPU instruction caches completely",
                "C": "It removes the need for type validation schemas",
                "D": "It forces every variable to be global",
            },
            "correct_answer": "A",
            "explanation": "Immutability ensures data cannot be modified unexpectedly by secondary routines.",
            "concept_tag": "State Immutability",
        },
        {
            "question": f"Which approach is recommended for managing asynchronous operations in {topic}?",
            "options": {
                "A": "Block the main execution thread indefinitely until network I/O finishes",
                "B": "Utilize non-blocking async/await or promise handlers with loading states",
                "C": "Ignore all rejected responses silently",
                "D": "Terminate the program whenever a network request takes longer than 1 second",
            },
            "correct_answer": "B",
            "explanation": "Async/await patterns preserve UI responsiveness and handle I/O gracefully.",
            "concept_tag": "Asynchronous Patterns",
        },
        {
            "question": f"How should resource leaks (e.g., active listeners or file handles) be prevented in {topic}?",
            "options": {
                "A": "Explicitly close file handles and unsubscribe listeners in cleanup routines",
                "B": "Rely entirely on browser restarts to free up memory",
                "C": "Keep handles open forever because modern devices have large memory capacity",
                "D": "Allocate additional global listeners in loops",
            },
            "correct_answer": "A",
            "explanation": "Explicit cleanup prevents memory leaks and ensures resource longevity.",
            "concept_tag": "Resource Management",
        },
        {
            "question": f"What is the most effective method to ensure components in {topic} remain maintainable?",
            "options": {
                "A": "Adhering to single responsibility and separating business logic from presentation",
                "B": "Combining all application logic into a single monolithic source file",
                "C": "Avoiding code comments and documentation",
                "D": "Duplicating code patterns instead of writing reusable functions",
            },
            "correct_answer": "A",
            "explanation": "Modularity and separation of concerns make code testable, reusable, and maintainable.",
            "concept_tag": "Modular Architecture",
        },
    ]

    return [
        normalize_practice_question(q, idx, topic, level)
        for idx, q in enumerate(raw_bank[:count])
    ]


def evaluate_practice_answers(
    questions: List[Dict[str, Any]],
    submitted_answers: List[Union[str, int]]
) -> Dict[str, Any]:
    """Evaluate submitted practice quiz answers with type safety for both letters and integer indices."""
    if len(questions) != len(submitted_answers):
        raise ValueError(
            f"Number of submitted answers ({len(submitted_answers)}) must match questions ({len(questions)})."
        )

    letters = ["A", "B", "C", "D"]
    correct_answers = 0
    feedback = []
    weak_areas = []
    strong_areas = []

    for index, question in enumerate(questions):
        raw_sub = submitted_answers[index]

        # Safe parsing of submitted answer (handles both int 0..3 and str "A".."D")
        if isinstance(raw_sub, int):
            user_idx = raw_sub
            user_letter = letters[user_idx] if 0 <= user_idx < 4 else str(user_idx)
        else:
            user_str = str(raw_sub).strip().upper()
            if user_str.isdigit():
                user_idx = int(user_str)
                user_letter = letters[user_idx] if 0 <= user_idx < 4 else user_str
            else:
                user_letter = user_str
                user_idx = letters.index(user_letter) if user_letter in letters else -1

        correct_letter = str(question.get("correct_answer", "A")).strip().upper()
        correct_idx = question.get("correct_index", letters.index(correct_letter) if correct_letter in letters else 0)

        is_match = (user_letter == correct_letter) or (user_idx == correct_idx)
        concept = question.get("concept_tag") or f"Concept {index + 1}"

        if is_match:
            correct_answers += 1
            result = "Correct"
            if concept not in strong_areas:
                strong_areas.append(concept)
        else:
            result = "Incorrect"
            if concept not in weak_areas:
                weak_areas.append(concept)

        feedback.append({
            "question": question.get("question", ""),
            "submitted_answer": user_letter,
            "correct_answer": correct_letter,
            "result": result,
            "explanation": question.get("explanation", ""),
            "concept_tag": concept,
        })

    total_questions = len(questions)
    percentage = round((correct_answers / total_questions) * 100, 1) if total_questions > 0 else 0.0

    return {
        "correct_answers": correct_answers,
        "total_questions": total_questions,
        "percentage": percentage,
        "feedback": feedback,
        "weak_areas": weak_areas,
        "strong_areas": strong_areas,
    }
