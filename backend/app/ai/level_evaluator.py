from typing import List, Dict, Any, Union


def evaluate_level(
    questions: List[Dict[str, Any]],
    submitted_answers: List[Union[str, int]]
) -> Dict[str, Any]:
    """Evaluate placement quiz answers to assign a calibrated learning tier.
    
    Robust to both letter answers ("A".."D") and 0-indexed integer answers (0..3).
    Extracts weak and strong concept areas for curriculum personalization.
    """
    if not questions:
        raise ValueError("Questions cannot be empty.")

    if len(questions) != len(submitted_answers):
        raise ValueError(
            f"Number of answers ({len(submitted_answers)}) must match questions ({len(questions)})."
        )

    letters = ["A", "B", "C", "D"]
    total_questions = len(questions)
    correct_answers = 0
    weak_areas = []
    strong_areas = []

    for index, question in enumerate(questions):
        user_val = submitted_answers[index]

        # Normalize user answer to index (0..3) and letter ("A".."D")
        if isinstance(user_val, int):
            user_idx = user_val
            user_letter = letters[user_idx] if 0 <= user_idx < 4 else str(user_idx)
        else:
            user_str = str(user_val).strip().upper()
            if user_str.isdigit():
                user_idx = int(user_str)
                user_letter = letters[user_idx] if 0 <= user_idx < 4 else user_str
            else:
                user_letter = user_str
                user_idx = letters.index(user_letter) if user_letter in letters else -1

        # Check correct answer from question
        correct_letter = str(question.get("correct_answer", "A")).strip().upper()
        correct_idx = question.get("correct_index", letters.index(correct_letter) if correct_letter in letters else 0)

        is_correct = (user_letter == correct_letter) or (user_idx == correct_idx)
        concept = question.get("concept_tag") or f"Concept Milestone {index + 1}"

        if is_correct:
            correct_answers += 1
            if concept not in strong_areas:
                strong_areas.append(concept)
        else:
            if concept not in weak_areas:
                weak_areas.append(concept)

    percentage = round((correct_answers / total_questions) * 100, 1)

    if percentage < 50:
        level = "Beginner"
        summary = (
            f"Demonstrated foundational familiarity ({correct_answers}/{total_questions}). "
            f"Curriculum will focus on strengthening fundamental architecture and {weak_areas[0] if weak_areas else 'core syntax'}."
        )
    elif percentage < 80:
        level = "Intermediate"
        summary = (
            f"Solid conceptual grasp ({correct_answers}/{total_questions}). "
            f"Curriculum will refine edge-case handling, practical design patterns, and {weak_areas[0] if weak_areas else 'modularity'}."
        )
    else:
        level = "Advanced"
        summary = (
            f"Exceptional technical mastery ({correct_answers}/{total_questions}). "
            f"Curriculum will fast-track into advanced patterns, architecture optimization, and capstone synthesis."
        )

    return {
        "correct_answers": correct_answers,
        "total_questions": total_questions,
        "percentage": percentage,
        "level": level,
        "weak_areas": weak_areas,
        "strong_areas": strong_areas,
        "summary": summary,
    }
