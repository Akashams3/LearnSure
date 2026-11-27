from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.quiz import Topic, Lesson
from app.schemas.quiz import TopicResponse, LessonResponse

router = APIRouter(tags=["Topics & Lessons"])


def ensure_default_topics_and_lessons(db: Session):
    """Seed initial topics and lessons if the tables are empty, and backfill default final projects."""
    default_projects = {
        "web-dev": {
            "final_project_title": "Full-Stack Task & Analytics Web Application",
            "final_project_description": "Build an interactive full-stack web application featuring modular React/TypeScript components, RESTful backend routes, authentication, and persistent database storage.",
            "final_project_outcomes": [
                "Modular frontend component architecture with state management",
                "REST API routes with validation and error handling",
                "User authentication flow (JWT or session)",
                "Persistent database integration"
            ],
        },
        "python-core": {
            "final_project_title": "Production FastAPI Microservice with ORM & Auth",
            "final_project_description": "Architect and implement a clean FastAPI backend service featuring Pydantic request/response schemas, dependency injection, JWT authentication, and SQLAlchemy database persistence.",
            "final_project_outcomes": [
                "FastAPI dependency injection and router architecture",
                "Pydantic schema validation and structured error responses",
                "SQLAlchemy ORM models and database CRUD operations",
                "JWT authentication and unit/API tests"
            ],
        },
        "dsa-core": {
            "final_project_title": "Algorithmic Engine & Data Structure Toolkit",
            "final_project_description": "Implement a benchmarked library or CLI/API service solving real-world problems using Hash Maps, Trees, Graphs (BFS/DFS/Shortest Path), and Dynamic Programming with complexity tests.",
            "final_project_outcomes": [
                "Clean implementation of core data structures (Hash Map, Tree, Graph)",
                "Graph traversal or dynamic programming algorithm",
                "Modular OOP / clean code structure",
                "Comprehensive automated test suite verifying edge cases"
            ],
        },
    }

    existing_topics = db.query(Topic).all()
    if existing_topics:
        changed = False
        for t in existing_topics:
            if not getattr(t, "final_project_title", None):
                preset = default_projects.get(t.id)
                if preset:
                    t.final_project_title = preset["final_project_title"]
                    t.final_project_description = preset["final_project_description"]
                    t.final_project_outcomes = preset["final_project_outcomes"]
                else:
                    t.final_project_title = f"{t.title} Capstone Project"
                    t.final_project_description = f"Design and build a complete working software project demonstrating the core principles of {t.title}."
                    t.final_project_outcomes = [
                        f"Core implementation demonstrating {t.title}",
                        "Modular clean code architecture and error handling",
                        "Documentation and verifiable test cases"
                    ]
                changed = True
        if changed:
            db.commit()
        return

    topics_data = [
        {
            "id": "web-dev",
            "title": "Modern Full-Stack Web Development",
            "description": "Master React, modern TypeScript, REST APIs, asynchronous state management, and modern component design.",
            "category": "Web Development",
            "difficulty": "All Levels",
            "total_lessons": 3,
            **default_projects["web-dev"],
            "lessons": [
                {
                    "id": "lesson-web-1",
                    "title": "React Component Architecture & State Lifecycles",
                    "difficulty": "Beginner",
                    "summary": "Core mental models for declarative UI, unidirectional data flow, and predictable state rendering.",
                    "content": """# React Component Architecture & State Lifecycles

In modern frontend engineering, user interfaces are treated as a pure projection of application state:
$$UI = f(State)$$

### Key Concepts
1. **Unidirectional Data Flow**: State flows downward via props, events flow upward via callbacks.
2. **Immutability**: Never mutate state directly; always create new objects or arrays to trigger deterministic re-renders.
3. **Declarative Rendering**: Describe *what* the UI should look like for a given state rather than issuing step-by-step DOM mutations.

### Practical Code Pattern
```typescript
interface CounterProps {
  initialCount?: number;
  onThresholdReached?: (count: number) => void;
}

export function Counter({ initialCount = 0, onThresholdReached }: CounterProps) {
  const [count, setCount] = useState(initialCount);

  const increment = () => {
    setCount((prev) => {
      const next = prev + 1;
      if (next >= 10 && onThresholdReached) onThresholdReached(next);
      return next;
    });
  };

  return (
    <button onClick={increment} className="btn-primary">
      Count: {count}
    </button>
  );
}
```
""",
                    "key_takeaways": [
                        "Always update state functionally when next state depends on current state.",
                        "Keep component props strictly typed and minimal.",
                        "Separate UI presentation from side effects."
                    ],
                    "order_index": 1
                },
                {
                    "id": "lesson-web-2",
                    "title": "Asynchronous Data Fetching & Error Boundaries",
                    "difficulty": "Intermediate",
                    "summary": "Handling network latency, race conditions, abort controllers, and error recovery gracefully.",
                    "content": """# Asynchronous Data Fetching & Error Boundaries

Handling asynchronous data requires accounting for all lifecycle states: **Idle**, **Loading**, **Success**, and **Error**.

### Best Practices
- **Cancellation**: Use `AbortController` to cancel in-flight requests when components unmount.
- **Race Condition Prevention**: Ensure outdated responses don't overwrite fresh data.
- **Error Boundaries**: Catch render crashes gracefully without freezing the entire browser tab.
""",
                    "key_takeaways": [
                        "Always provide a user-facing retry mechanism for failed network requests.",
                        "Clean up subscriptions and controllers in useEffect return callbacks.",
                        "Use optimistic updates cautiously with rollback capabilities."
                    ],
                    "order_index": 2
                }
            ]
        },
        {
            "id": "python-core",
            "title": "Python Core & Backend Engineering",
            "difficulty": "All Levels",
            "description": "Deep dive into clean Python programming, FastAPI async web endpoints, SQLAlchemy ORM, and high-performance server architectures.",
            "category": "Backend Development",
            "total_lessons": 2,
            **default_projects["python-core"],
            "lessons": [
                {
                    "id": "lesson-py-1",
                    "title": "FastAPI Dependency Injection & Type Safety",
                    "difficulty": "Beginner",
                    "summary": "Building scalable, self-documenting APIs with Pydantic schemas and FastAPI Depends.",
                    "content": """# FastAPI Dependency Injection & Type Safety

FastAPI combines Python type annotations with a powerful Dependency Injection system.

### Why Dependency Injection?
- **Decoupling**: Database connections, authentication tokens, and service clients can be swapped easily during testing.
- **Clean Contracts**: Endpoints declare exactly what they require to execute.
- **Automated OpenAPI**: Interactive Swagger docs are generated without extra effort.
""",
                    "key_takeaways": [
                        "Use Pydantic models for request validation and response filtering.",
                        "Leverage yield dependencies for safe resource cleanup (like DB sessions).",
                        "Use HTTPException with appropriate HTTP status codes."
                    ],
                    "order_index": 1
                }
            ]
        },
        {
            "id": "dsa-core",
            "title": "Data Structures & Algorithms",
            "description": "Essential computer science problem solving: Big-O analysis, Hash Maps, Trees, Graphs, and Dynamic Programming.",
            "category": "Computer Science",
            "difficulty": "Intermediate",
            "total_lessons": 1,
            **default_projects["dsa-core"],
            "lessons": [
                {
                    "id": "lesson-dsa-1",
                    "title": "Asymptotic Analysis & Hash Maps",
                    "difficulty": "Beginner",
                    "summary": "Understanding time and space complexity, hash collisions, and constant-time lookups.",
                    "content": """# Asymptotic Complexity & Hash Maps

Hash tables offer average-case $O(1)$ lookups, insertions, and deletions by computing hash values for arbitrary keys.
""",
                    "key_takeaways": [
                        "Space-time trade-offs are frequent in algorithm design.",
                        "Hash collisions can degrade lookup time from O(1) to O(N).",
                        "Profile before optimizing prematurely."
                    ],
                    "order_index": 1
                }
            ]
        }
    ]

    for t_data in topics_data:
        lessons = t_data.pop("lessons")
        topic_obj = Topic(**t_data)
        db.add(topic_obj)
        db.flush()

        for l_data in lessons:
            l_obj = Lesson(topic_id=topic_obj.id, **l_data)
            db.add(l_obj)

    db.commit()


@router.get("/api/topics", response_model=List[TopicResponse])
def get_topics(db: Session = Depends(get_db)):
    """Retrieve all available learning topics."""
    ensure_default_topics_and_lessons(db)
    topics = db.query(Topic).all()
    return [
        TopicResponse(
            id=t.id,
            title=t.title,
            description=t.description,
            category=t.category,
            difficulty=t.difficulty,
            total_lessons=t.total_lessons,
            total_days=getattr(t, "total_days", 7) or 7,
            final_project_title=getattr(t, "final_project_title", None),
            final_project_description=getattr(t, "final_project_description", None),
            final_project_outcomes=getattr(t, "final_project_outcomes", None) or [],
        )
        for t in topics
    ]


@router.get("/api/lessons/{lesson_id}", response_model=LessonResponse)
def get_lesson(lesson_id: str, db: Session = Depends(get_db)):
    """Retrieve lesson content and interactive study material."""
    ensure_default_topics_and_lessons(db)
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lesson '{lesson_id}' not found."
        )

    return LessonResponse(
        id=lesson.id,
        topic_id=lesson.topic_id,
        title=lesson.title,
        difficulty=lesson.difficulty,
        summary=lesson.summary,
        content=lesson.content,
        key_takeaways=lesson.key_takeaways or [],
        order_index=lesson.order_index
    )
