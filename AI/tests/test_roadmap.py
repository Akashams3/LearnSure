
from roadmap import generate_roadmap

result = generate_roadmap(
    topic="Python",
    level="Beginner",
    goal="Become confident in Python programming",
    daily_minutes=60
)

print("\n--- PERSONALIZED LEARNING ROADMAP ---")

print("Topic:", result["topic"])
print("Level:", result["level"])
print("Goal:", result["goal"])
print("Daily Study Time:", result["daily_study_time"], "minutes")

for day in result["roadmap"]:
    print(f"\nDay {day['day']}: {day['focus']}")
    print("Task:", day["task"])