
from placement_quiz import generate_placement_quiz
from level_evaluator import evaluate_level
from roadmap import generate_roadmap
from chatbot import ask_tutor
from practice_quiz import (
    generate_practice_quiz,
    evaluate_practice_answers
)


def start_learning_assistant():

    print("\n===== AI POWERED PERSONALIZED LEARNING ASSISTANT =====")

    name = input("\nEnter your name: ")
    topic = input("What do you want to learn? ")
    goal = input("What is your learning goal? ")

    daily_minutes = int(
        input("How many minutes can you study daily? ")
    )

    print("\nStudent details collected successfully!")

    print("\nName:", name)
    print("Topic:", topic)
    print("Goal:", goal)
    print("Daily Study Time:", daily_minutes, "minutes")


    # Step 1: Assess student's current knowledge

    print("\n===== PLACEMENT ASSESSMENT =====")

    questions = generate_placement_quiz(
        topic=topic,
        number_of_questions=5
    )

    for i, question in enumerate(questions, start=1):

        print(f"\nQ{i}. {question['question']}")

        for option, text in question["options"].items():
            print(f"{option}. {text}")

    submitted_answers = []

    for i in range(len(questions)):

        answer = input(f"\nYour answer for Q{i+1} (A/B/C/D): ").upper()

        submitted_answers.append(answer)


        
    # Step 2: Evaluate student's answers

    result = evaluate_level(
        questions,
        submitted_answers
    )

    level = result["level"]

    print("\n===== ASSESSMENT RESULT =====")

    print("Correct Answers:", result["correct_answers"])
    print("Total Questions:", result["total_questions"])
    print("Score:", result["percentage"], "%")
    print("Your Current Level:", level)

    
    # Step 3: Generate personalized learning roadmap

    print("\n===== YOUR PERSONALIZED LEARNING ROADMAP =====")

    plan = generate_roadmap(
        topic=topic,
        level=level,
        goal=goal,
        daily_minutes=daily_minutes
    )

    for day in plan["roadmap"]:

        print(f"\nDay {day['day']}: {day['focus']}")
        print("Task:", day["task"])


    
    # Step 4: Start interactive AI tutoring session

    print("\n===== AI TUTOR SESSION =====")
    print("Ask your questions about", topic)
    print("Type 'exit' to end the session.")

    chat_history = []

    while True:

        question = input("\nYou: ")

        if question.lower() == "exit":
            print("Ending tutor session...")
            break

        answer = ask_tutor(
            topic=topic,
            level=level,
            question=question,
            chat_history=chat_history
        )

        print("\nAI Tutor:", answer)

    
    # Step 5: Practice quiz

    choice = input("\nWould you like to attempt a practice quiz? (yes/no): ")

    if choice.lower() == "yes":

        print("\n===== PRACTICE QUIZ =====")

        practice_questions = generate_practice_quiz(
            topic=topic,
            level=level,
            number_of_questions=5
        )

        for i, question in enumerate(practice_questions, start=1):

            print(f"\nQ{i}. {question['question']}")

            for option, text in question["options"].items():
                print(f"{option}. {text}")

        practice_answers = []

        for i in range(len(practice_questions)):

            answer = input(
                f"\nYour answer for Q{i+1} (A/B/C/D): "
            ).upper()

            practice_answers.append(answer)

        practice_result = evaluate_practice_answers(
            practice_questions,
            practice_answers
        )

        print("\n===== PRACTICE QUIZ RESULT =====")

        print("Correct Answers:", practice_result["correct_answers"])
        print("Total Questions:", practice_result["total_questions"])
        print("Score:", practice_result["percentage"], "%")

        for item in practice_result["feedback"]:

            print("\nQuestion:", item["question"])
            print("Your Answer:", item["submitted_answer"])
            print("Correct Answer:", item["correct_answer"])
            print("Result:", item["result"])
            print("Explanation:", item["explanation"])


        
if __name__ == "__main__":
    start_learning_assistant()