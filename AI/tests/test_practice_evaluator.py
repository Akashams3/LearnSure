
from practice_quiz import evaluate_practice_answers

questions = [
    {
        "question": "Which keyword defines a function in Python?",
        "options": {
            "A": "function",
            "B": "def",
            "C": "fun",
            "D": "define"
        },
        "correct_answer": "B",
        "explanation": "The def keyword is used to define functions."
    },
    {
        "question": "Which data type is immutable?",
        "options": {
            "A": "List",
            "B": "Dictionary",
            "C": "Tuple",
            "D": "Set"
        },
        "correct_answer": "C",
        "explanation": "Tuples cannot be modified after creation."
    }
]

submitted_answers = ["B", "A"]

result = evaluate_practice_answers(
    questions,
    submitted_answers
)

print(result)