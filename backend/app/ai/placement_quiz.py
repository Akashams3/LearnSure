import json
import uuid

try:
    from gemini_client import generate_response, clean_json_text
except ImportError:
    from .gemini_client import generate_response, clean_json_text


def normalize_question(q: dict, index: int, topic: str) -> dict:
    """Normalize question fields for both CLI (dict options) and Web API (list options)."""
    options_raw = q.get("options", {})
    letters = ["A", "B", "C", "D"]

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

    concept_tags = [
        "Architecture & Vocabulary",
        "Variables & Scoping",
        "Control Flow & Execution",
        "Data Collections & Structures",
        "Error Resilience & Testing",
    ]
    concept_tag = q.get("concept_tag") or concept_tags[index % len(concept_tags)]

    return {
        "id": q.get("id") or f"pl-q-{uuid.uuid4().hex[:6]}",
        "question": q.get("question", "Conceptual Question"),
        "options": options_dict,            # Dict {"A": ..., "B": ...} for terminal CLI
        "options_list": options_list,        # List [str] for REST API / React UI
        "correct_answer": correct_answer,    # "A".."D" for CLI matching
        "correct_index": correct_index,      # 0..3 for React state matching
        "difficulty": q.get("difficulty", "Beginner" if index < 2 else "Intermediate"),
        "explanation": q.get("explanation", f"Core concept in {topic}."),
        "concept_tag": concept_tag,
    }


def generate_placement_quiz(topic: str, number_of_questions: int = 5):
    """Generate diagnostic placement assessment questions via Gemini with graceful fallback."""
    clean_topic = (topic or "Computer Science").strip() or "Computer Science"
    target_count = max(3, min(10, number_of_questions or 5))

    try:
        prompt = f"""
        You are an expert technical assessment creator.

        Generate exactly {target_count} multiple-choice questions
        to assess a student's existing knowledge of {clean_topic}.

        Requirements:
        1. Start with basic fundamentals and gradually increase difficulty.
        2. Each question must have exactly four options: "A", "B", "C", and "D".
        3. Include only one correct answer ("A", "B", "C", or "D").
        4. Include a concise technical explanation.
        5. Include a "concept_tag" classifying the underlying skill.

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
                    "explanation": "Concise technical explanation",
                    "concept_tag": "Skill Area"
                }}
            ]
        }}
        """

        response = generate_response(prompt, json_mode=True)
        cleaned_json = clean_json_text(response)
        data = json.loads(cleaned_json)

        raw_questions = data.get("questions", [])
        if not raw_questions:
            raise ValueError("No questions returned in JSON payload.")

        normalized = [
            normalize_question(q, idx, clean_topic)
            for idx, q in enumerate(raw_questions[:target_count])
        ]
        return normalized

    except Exception as e:
        raise RuntimeError(f"Live placement quiz generation failed: {e}")


def get_fallback_questions(topic: str, count: int = 5):
    """Calibrated offline fallback placement questions."""
    raw_bank = [
        {
            "question": f"What is the primary role and mental model of {topic}?",
            "options": {
                "A": f"To solve computational problems and automate workflows systematically using {topic}",
                "B": "To increase hardware processing speed without executing instructions",
                "C": "To alter physical display resolution on the host monitor",
                "D": "To replace operating system drivers directly",
            },
            "correct_answer": "A",
            "explanation": f"{topic} provides structured abstractions to solve problems and express application logic.",
            "concept_tag": "System Architecture & Purpose",
        },
        {
            "question": f"In {topic}, what is the significance of variable scope and lifecycles?",
            "options": {
                "A": "Scope determines the visibility and lifetime of identifiers across execution blocks",
                "B": "Scope prevents code from being compiled on different operating systems",
                "C": "Scope automatically converts all integers into floating point numbers",
                "D": "Scope ensures variables are accessible globally from any memory address",
            },
            "correct_answer": "A",
            "explanation": "Scoping rules prevent unintended variable collisions and maintain encapsulation.",
            "concept_tag": "Variables & Scope Management",
        },
        {
            "question": f"Which control flow pattern is best suited for executing logic conditionally in {topic}?",
            "options": {
                "A": "An infinite loop without an exit condition",
                "B": "If-else branching statements or pattern matching guards",
                "C": "Deleting variable declarations at runtime",
                "D": "Direct memory address jumps bypassing stack frames",
            },
            "correct_answer": "B",
            "explanation": "Conditional statements allow deterministic execution paths based on evaluated boolean expressions.",
            "concept_tag": "Control Flow & Branching",
        },
        {
            "question": f"When organizing related data records in {topic}, why are structured collections preferred?",
            "options": {
                "A": "They allow related elements to be traversed, indexed, and transformed cleanly",
                "B": "They consume zero memory on modern 64-bit architectures",
                "C": "They eliminate the requirement for runtime error handling",
                "D": "They force all execution to run in a single synchronous thread",
            },
            "correct_answer": "A",
            "explanation": "Structured collections (arrays, lists, maps) provide predictable access patterns and memory locality.",
            "concept_tag": "Data Structures & Collections",
        },
        {
            "question": f"What is the recommended practice for handling potential runtime failures in {topic}?",
            "options": {
                "A": "Suppress all error messages silently so users never notice glitches",
                "B": "Implement structured exception handling with logging and safe fallback states",
                "C": "Restart the host operating system whenever a validation check fails",
                "D": "Ignore boundary constraints and assume all incoming payloads are valid",
            },
            "correct_answer": "B",
            "explanation": "Defensive exception handling and informative fallbacks ensure reliability under edge conditions.",
            "concept_tag": "Resilience & Error Handling",
        },
    ]

    return [normalize_question(q, idx, topic) for idx, q in enumerate(raw_bank[:count])]
