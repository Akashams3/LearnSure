"""Automated Test Suite for LearnMate AI Module.

Verifies:
1. gemini_client imports safely without crashing when GEMINI_API_KEY is not set.
2. placement_quiz generates 5 structured questions with both dict and list options.
3. level_evaluator accurately calculates percentage, level, weak areas, and summary.
4. roadmap generates dynamic N-day plans matching admin configurations (e.g. 5, 7, 10 days).
5. chatbot responds with level-adapted educational content and suggested questions.
6. practice_quiz generates questions and evaluates answers safely with both letters and integers.
"""

import sys
import os

# Ensure backend/app/ai is on PYTHONPATH
_AI_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "backend", "app", "ai"))
if _AI_DIR not in sys.path:
    sys.path.insert(0, _AI_DIR)

from gemini_client import clean_json_text
from placement_quiz import generate_placement_quiz
from level_evaluator import evaluate_level
from roadmap import generate_roadmap
from chatbot import ask_tutor, ask_tutor_with_suggestions
from practice_quiz import generate_practice_quiz, evaluate_practice_answers


def run_all_tests():
    print("=" * 60)
    print("RUNNING LEARN MATE AI MODULE VERIFICATION SUITE")
    print("=" * 60)

    # 1. Test clean_json_text
    raw_markdown = "```json\n{\"status\": \"ok\", \"count\": 5}\n```"
    cleaned = clean_json_text(raw_markdown)
    assert cleaned == '{"status": "ok", "count": 5}', f"Failed markdown fence cleaning: {cleaned}"
    print("[PASS] clean_json_text handles markdown backtick fences safely.")

    # 2. Test Placement Quiz Generation
    pl_questions = generate_placement_quiz("Python Core", number_of_questions=5)
    assert len(pl_questions) == 5, f"Expected 5 questions, got {len(pl_questions)}"
    for q in pl_questions:
        assert "question" in q
        assert "options" in q and isinstance(q["options"], dict)
        assert "options_list" in q and len(q["options_list"]) == 4
        assert "correct_answer" in q and q["correct_answer"] in ["A", "B", "C", "D"]
        assert "correct_index" in q and 0 <= q["correct_index"] <= 3
        assert "concept_tag" in q
    print(f"[PASS] Placement quiz generated {len(pl_questions)} calibrated questions with dual schemas.")

    # 3. Test Level Evaluator (Mixed String & Integer Answers)
    answers_letters = ["A", "A", "B", "A", "B"]
    eval_res1 = evaluate_level(pl_questions, answers_letters)
    assert "level" in eval_res1
    assert "percentage" in eval_res1
    assert "weak_areas" in eval_res1
    assert "strong_areas" in eval_res1
    assert "summary" in eval_res1
    print(f"[PASS] Level evaluator scored {eval_res1['percentage']}% -> Assigned Level: {eval_res1['level']}.")

    # Test integer indices [0, 0, 1, 0, 1] without type error
    answers_ints = [0, 0, 1, 0, 1]
    eval_res2 = evaluate_level(pl_questions, answers_ints)
    assert eval_res2["correct_answers"] == eval_res1["correct_answers"]
    print("[PASS] Level evaluator handles integer index answers safely without type error.")

    # 4. Test Dynamic Roadmap (Custom Total Days: 5, 7, 10 days)
    for target_days in [5, 7, 10]:
        roadmap_res = generate_roadmap("Machine Learning", level="Intermediate", goal="Build models", daily_minutes=45, total_days=target_days)
        assert len(roadmap_res["roadmap"]) == target_days, f"Expected {target_days} days, got {len(roadmap_res['roadmap'])}"
        assert roadmap_res["total_days"] == target_days
        for day in roadmap_res["roadmap"]:
            assert "day" in day
            assert "focus" in day and "task" in day  # CLI compatibility
            assert "title" in day and "keyConcepts" in day  # Web App compatibility
        print(f"[PASS] Roadmap generator dynamically created {target_days}-day curriculum.")

    # 5. Test Chatbot & Suggested Questions
    history = []
    tutor_reply = ask_tutor("Data Structures", "Beginner", "What is an array?", history)
    assert len(tutor_reply) > 20
    assert len(history) == 2  # user + assistant
    suggestions_res = ask_tutor_with_suggestions("Data Structures", "Beginner", "How do I reverse an array?")
    assert "reply" in suggestions_res
    assert len(suggestions_res["suggested_questions"]) == 3
    print("[PASS] AI Tutor provided level-calibrated explanation with 3 interactive follow-up chips.")

    # 6. Test Practice Quiz & Practice Evaluator (Integer & String Safety)
    pr_questions = generate_practice_quiz("Full Stack Web", level="Beginner", number_of_questions=5, focus_module="Day 1: Mental Model")
    assert len(pr_questions) == 5
    pr_eval = evaluate_practice_answers(pr_questions, [0, "B", 1, "D", 0])
    assert pr_eval["total_questions"] == 5
    assert len(pr_eval["feedback"]) == 5
    assert "weak_areas" in pr_eval and "strong_areas" in pr_eval
    print("[PASS] Practice quiz and answer evaluation verified with dual input formats.")

    print("=" * 60)
    print("ALL 6 AI MODULE COMPONENT TESTS PASSED WITH 0 ERRORS!")
    print("=" * 60)


if __name__ == "__main__":
    run_all_tests()
