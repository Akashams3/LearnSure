
from placement_quiz import generate_placement_quiz

questions = generate_placement_quiz(
    topic="Python",
    number_of_questions=5
)

for i, question in enumerate(questions, start=1):

    print(f"\nQuestion {i}:")
    print(question["question"])

    for option, text in question["options"].items():
        print(f"{option}. {text}")