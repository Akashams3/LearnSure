


from chatbot import ask_tutor

history = []

answer = ask_tutor(
    topic="Java",
    level="Beginner",
    question="What are variables?",
    chat_history=history
)

print("\nAI Tutor:", answer)

print("\nConversation History:")
print(history)