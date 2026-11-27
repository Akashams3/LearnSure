# AI — LearnSure Shared AI Modules

This folder is the **canonical source** for all shared AI logic in LearnSure.

> [!NOTE]
> The actual Python source files live in `../backend/app/ai/`.  
> This top-level `AI/` folder exists for clarity and houses the test suite only.

## Contents

```
AI/
├── README.md           ← you are here
├── requirements.txt    ← thin pointer (install via backend)
└── tests/              ← consolidated AI unit tests
    ├── test_ai_suite.py
    ├── test_chatbot.py
    ├── test_gemini.py
    ├── test_level_evaluator.py
    ├── test_placement_quiz.py
    ├── test_practice_evaluator.py
    ├── test_practice_quiz.py
    └── test_roadmap.py
```

## Modules (in `backend/app/ai/`)

| Module | Purpose |
|--------|---------|
| `gemini_client.py` | Base Gemini API wrapper |
| `chatbot.py` | AI tutor chat session |
| `placement_quiz.py` | Adaptive placement assessment generator |
| `practice_quiz.py` | Practice quiz generator |
| `level_evaluator.py` | Scores quiz results and assigns skill level |
| `roadmap.py` | Generates personalised study roadmap |

## Running Tests

```bash
cd backend
python -m pytest ../AI/tests/ -v
```
