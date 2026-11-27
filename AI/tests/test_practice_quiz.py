
from practice_quiz import (
    generate_practice_quiz,
    evaluate_practice_answers
)

# Generate questions
questions = generate_practice_quiz(
    topic="Python",
    level="Beginner",
    number_of_questions=5
)

print("\n--- PRACTICE QUIZ ---")

for i, question in enumerate(questions, start=1):

    print(f"\nQ{i}. {question['question']}")

    for option, text in question["options"].items():
        print(f"{option}. {text}")

# Collect answers
submitted_answers = []

for i in range(len(questions)):
    answer = input(f"Your answer for Q{i+1} (A/B/C/D): ").upper()
    submitted_answers.append(answer)

# Evaluate answers
result = evaluate_practice_answers(
    questions,
    submitted_answers
)

print("\n--- QUIZ RESULTS ---")
print("Correct Answers:", result["correct_answers"])
print("Total Questions:", result["total_questions"])
print("Percentage:", result["percentage"], "%")

for item in result["feedback"]:
    print(f"\nQuestion: {item['question']}")
    print("Your Answer:", item["submitted_answer"])
    print("Correct Answer:", item["correct_answer"])
    print("Result:", item["result"])
    print("Explanation:", item["explanation"])