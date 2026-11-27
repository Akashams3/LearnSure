import json
import re
from typing import List, Optional, Dict, Any

try:
    from gemini_client import generate_response, clean_json_text
except ImportError:
    from .gemini_client import generate_response, clean_json_text


def is_simple_greeting(text: str) -> bool:
    """Detect if student input is just a casual greeting or opening pleasantry."""
    if not text:
        return False
    clean = re.sub(r"[^\w\s]", "", text.strip().lower())
    words = clean.split()
    if not words:
        return False

    greetings = {
        "hi", "hello", "hey", "hi there", "hello there", "hey there",
        "good morning", "good afternoon", "good evening", "good day",
        "howdy", "greetings", "sup", "whats up", "what's up", "yo",
        "hi tutor", "hello tutor", "hey tutor", "hi ai", "hello ai",
        "hi learnmate", "hello learnmate", "hey learnmate",
    }
    if clean in greetings:
        return True

    if words[0] in {"hi", "hello", "hey", "howdy", "yo"} and len(words) <= 3:
        return True

    return False


def create_tutor_prompt(
    topic: str,
    level: str,
    question: str,
    chat_history: Optional[List[dict]] = None,
    student_name: Optional[str] = None,
    module_title: Optional[str] = None,
) -> str:
    """Construct an educational tutor prompt calibrated to student level and conversational context."""
    if level == "Beginner":
        instruction = "Explain concepts in clear, simple language with relatable real-world analogies and beginner-friendly code snippets."
    elif level == "Intermediate":
        instruction = "Explain concepts with practical design patterns, idiomatic code examples, and trade-off considerations."
    else:
        instruction = "Provide deep architectural analysis, internal runtime mechanics, performance implications, and production-grade patterns."

    history_text = ""
    if chat_history:
        for message in chat_history[-6:]:
            role = "Student" if message.get("role") == "user" else "AI Tutor"
            history_text += f"\n{role}: {message.get('content', '')}"

    current_focus = f"{module_title} in {topic}" if module_title else topic

    prompt = f"""
    You are LearnMate AI, an expert, encouraging, conversational technical tutor.

    Subject: {topic}
    Current Module Focus: {current_focus}
    Student Proficiency Level: {level}
    Student Name: {student_name or 'Student'}

    Pedagogical Calibration:
    {instruction}

    Conversational Intelligence Rules:
    1. PROPORTIONATE RESPONSES:
       - Match the depth and scope of the student's question.
       - If the student gives a greeting or pleasantry (e.g. "hi", "hello", "how are you"): Respond warmly and briefly in 1-2 sentences. Ask what they'd like to learn today. DO NOT output full lectures, unrequested code blocks, or key takeaways for greetings!
       - If the student asks a quick, direct question (e.g. "What is an array?", "Is CSS a programming language?"): Give a direct, concise 1-2 paragraph answer.
       - If the student asks for an in-depth explanation, tutorial, or breakdown (e.g. "Explain recursion step by step", "How do I build X?"): Provide a well-structured breakdown with clear headings, intuition, practical examples, and brief key takeaways.
    2. TONE: Warm, encouraging, concise, mentor-like. Avoid unrequested walls of text.

    Conversation History:
    {history_text or "No prior messages."}

    Student's Current Question:
    {question}

    You MUST respond with valid JSON with two fields:
    1. "reply": Your conversational response in GitHub Flavored Markdown, calibrated to the query's scope.
    2. "suggested_questions": A list of exactly 3 relevant follow-up questions the student might want to ask next.

    Format:
    {{
        "reply": "Your markdown answer here...",
        "suggested_questions": [
            "Follow-up question 1",
            "Follow-up question 2",
            "Follow-up question 3"
        ]
    }}
    """
    return prompt.strip()


def ask_tutor_with_suggestions(
    topic: str,
    level: str,
    question: str,
    chat_history: Optional[List[dict]] = None,
    student_name: Optional[str] = None,
    module_title: Optional[str] = None,
) -> Dict[str, Any]:
    """Live AI Tutor interface providing real-time explanations and dynamic follow-up chips."""
    if chat_history is None:
        chat_history = []

    # Handle quick friendly greetings directly with natural, concise responses
    if is_simple_greeting(question):
        name_str = f" {student_name}" if student_name and student_name.lower() not in {"learner", "student", "user", "admin"} else " there"
        focus_topic = module_title if module_title else topic

        reply = (
            f"Hi{name_str}! I'm LearnMate AI, your personal technical tutor. "
            f"I'm excited to help you on your journey to learning {topic}!\n\n"
            f"What would you like to explore or work on today?"
        )
        suggestions = [
            f"What are the core foundations of {focus_topic}?",
            f"Walk me through a beginner roadmap for {focus_topic}",
            f"Test my current understanding with a quick challenge",
        ]

        chat_history.append({"role": "user", "content": question})
        chat_history.append({"role": "assistant", "content": reply})

        return {
            "reply": reply,
            "suggested_questions": suggestions,
        }

    prompt = create_tutor_prompt(
        topic=topic,
        level=level,
        question=question,
        chat_history=chat_history,
        student_name=student_name,
        module_title=module_title,
    )

    # Call Live LLM (Gemini or Groq) in JSON mode
    response_text = generate_response(prompt, json_mode=True)
    cleaned = clean_json_text(response_text)

    try:
        data = json.loads(cleaned)
        reply = data.get("reply", "")
        suggestions = data.get("suggested_questions", [])
        if not reply:
            reply = cleaned
    except Exception:
        reply = cleaned
        suggestions = [
            f"Can you give me a code example for {topic}?",
            f"How do I handle errors in {topic}?",
            "Can you test my understanding with a challenge?",
        ]

    chat_history.append({"role": "user", "content": question})
    chat_history.append({"role": "assistant", "content": reply})

    return {
        "reply": reply,
        "suggested_questions": suggestions[:3],
    }


def ask_tutor(
    topic: str,
    level: str,
    question: str,
    chat_history: Optional[List[dict]] = None,
    student_name: Optional[str] = None,
    module_title: Optional[str] = None,
) -> str:
    """Direct live AI tutor reply."""
    res = ask_tutor_with_suggestions(
        topic=topic,
        level=level,
        question=question,
        chat_history=chat_history,
        student_name=student_name,
        module_title=module_title,
    )
    return res["reply"]
