
from placement_quiz import generate_placement_quiz
from level_evaluator import evaluate_level

questions = generate_placement_quiz("Python", 5)

print("\n--- Python Placement Assessment ---")

for i, question in enumerate(questions, start=1):
    print(f"\nQ{i}. {question['question']}")

    for option, text in question["options"].items():
        print(f"{option}. {text}")

answers = []

for i in range(len(questions)):
    answer = input(f"Your answer for Q{i+1} (A/B/C/D): ").upper()
    answers.append(answer)

result = evaluate_level(questions, answers)

print("\n--- Assessment Result ---")
print("Correct Answers:", result["correct_answers"])
print("Total Questions:", result["total_questions"])
print("Percentage:", result["percentage"])
print("Your Learning Level:", result["level"])