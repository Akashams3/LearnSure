import os
import json
import re
from typing import List, Optional, Dict, Any
import httpx
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from app.models.project_verify.project_context import ProjectContext

load_dotenv()


class LlmSuggestedSkill(BaseModel):
    skill_name: str = Field(description="Name of the skill")
    confidence: float = Field(description="Confidence score (0.0 to 1.0)")
    rationale: str = Field(description="Rationale citing specific file paths / imports")
    proof_examples: List[str] = Field(default_factory=list)


class LlmQuestion(BaseModel):
    question_text: str
    question_focus: str  # 'conceptual' | 'codebase_specific'
    file_reference: Optional[str] = None
    line_reference: Optional[str] = None
    expected_key_points: List[str]
    reference_answer: str


class LlmSkillEvaluation(BaseModel):
    skill_name: str
    questions: List[LlmQuestion]


class LlmOutcomeEvaluation(BaseModel):
    stated_outcome: str
    status: str  # met | partial | not_met | not_verifiable
    evidence: Optional[str]
    gap: Optional[str]


class LlmSummary(BaseModel):
    overall_alignment: str
    alignment_score: float
    narrative: str
    outcome_evaluation: List[LlmOutcomeEvaluation]
    strengths: List[str]
    gaps: List[str]


class LlmEvaluationOutput(BaseModel):
    suggested_skills: List[LlmSuggestedSkill]
    evaluation_report_skills: List[LlmSkillEvaluation]
    summary: LlmSummary


class GeminiService:

    def __init__(self):
        self.client = None
        self.model = None
        self._initialized = False

    def _ensure_initialized(self):
        if self._initialized:
            return

        provider = os.getenv("LLM_PROVIDER", "gemini").lower()

        if provider == "gemini":
            api_key = os.getenv("GEMINI_API_KEY")
            if not api_key:
                raise ValueError("GEMINI_API_KEY environment variable is not set.")
            self.client = api_key
            self.model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

        elif provider == "anthropic":
            api_key = os.getenv("ANTHROPIC_API_KEY")
            if not api_key:
                raise ValueError("ANTHROPIC_API_KEY environment variable is not set.")
            try:
                import anthropic
            except ImportError:
                raise ValueError(
                    "The 'anthropic' package is not installed. Install it with 'pip install anthropic'."
                )
            self.client = anthropic.Anthropic(
                api_key=api_key,
                base_url=os.getenv("ANTHROPIC_API_BASE_URL", "https://api.anthropic.com"),
                http_client=httpx.Client(verify=self._verify_ssl(), timeout=60.0),
            )
            self.model = os.getenv("ANTHROPIC_MODEL", "claude-opus-4-1-20250805")

        elif provider == "openai":
            self.model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

        elif provider == "groq":
            self.model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

        else:
            raise ValueError("LLM_PROVIDER must be one of: gemini, anthropic, openai, groq.")

        self._initialized = True

    def _verify_ssl(self) -> bool:
        return os.getenv("LLM_VERIFY_SSL", "true").strip().lower() not in {
            "0", "false", "no", "off"
        }

    def _load_catalog(self) -> str:
        catalog_path = os.path.join(
            os.path.dirname(__file__), "..", "..", "catalog", "skills.json"
        )
        try:
            with open(catalog_path, "r", encoding="utf-8") as f:
                catalog = json.load(f)
            names = [s.get("skill_name", "") for s in catalog]
            return "Available skills: " + ", ".join(names)
        except Exception:
            return "No catalog available."

    def _build_prompt(
        self,
        llm_context: dict,
        catalog_info: str,
        parsed_outcomes: List[str],
        target_questions: int = 2,
    ) -> str:
        return f"""
You are an expert AI software engineering assessor and technical interviewer.
Your goal is to analyze the provided line-numbered project source code (lines prefixed with L1:, L2:, ...)
and produce BOTH a code evaluation report AND a set of verification interview questions WITH pre-generated reference answers.

TECHNICAL SKILL CATALOG:
{catalog_info}

PROJECT DATA:
{json.dumps(llm_context, indent=2)}

STRICT RULES:
1. ONLY suggest skills clearly demonstrated in the source code files.
2. NEVER suggest a skill when the evidence says it is missing, absent, or not used.
3. For EACH suggested skill (cap at top 5 most important skills so the interview stays focused):
   - Provide confidence (0.0 to 1.0), rationale citing exact file paths, and 1-3 proof_examples.
   - Generate EXACTLY {target_questions} interview questions:
     a) 1 "conceptual" question probing core principles of that skill in context of this project.
     b) 1 "codebase_specific" question that MUST cite a real file path AND exact line numbers (e.g. "In app/routers/auth.py lines 35-48, why did you implement ... this way?") asking the student WHY or HOW they wrote that specific code.
   - For EVERY question, include:
     - "file_reference": exact file path from the project (or null if purely conceptual)
     - "line_reference": exact line range like "lines 35-48" (or null if purely conceptual)
     - "expected_key_points": 2-4 concise bullet points required in a good answer
     - "reference_answer": a crisp, authoritative 2-4 sentence ideal answer that directly answers the question using details from that exact file & lines. This is stored in DB BEFORE asking the student!
4. Evaluate EVERY stated outcome individually:
{json.dumps(parsed_outcomes, indent=2)}
5. Provide overall_alignment ('strong'|'partial'|'weak'), alignment_score (0.0-1.0), narrative (2-4 sentences).
6. List at least 2-3 strengths and 2-3 gaps.

Return ONLY valid JSON matching this EXACT schema (no markdown fences, no prose):
{{
  "suggested_skills": [
    {{
      "skill_name": "FastAPI",
      "confidence": 0.95,
      "rationale": "Used APIRouter and Depends in app/main.py",
      "proof_examples": ["app/main.py: from fastapi import FastAPI"]
    }}
  ],
  "evaluation_report_skills": [
    {{
      "skill_name": "FastAPI",
      "proof_examples": ["app/main.py: app = FastAPI()"],
      "questions": [
        {{
          "question_text": "How does dependency injection with Depends() simplify database session lifecycle management in FastAPI?",
          "question_focus": "conceptual",
          "file_reference": null,
          "line_reference": null,
          "expected_key_points": ["Generator yield pattern", "Automatic teardown in finally", "Easy test overrides"],
          "reference_answer": "FastAPI's Depends() injects a generator dependency such as get_db() that yields a SQLAlchemy session before the route executes and closes it in a finally block afterward, ensuring clean connection lifecycle and easy mocking during tests."
        }},
        {{
          "question_text": "In app/routers/auth.py (lines 15-32), why did you separate token generation from the route handler and return TokenResponse?",
          "question_focus": "codebase_specific",
          "file_reference": "app/routers/auth.py",
          "line_reference": "lines 15-32",
          "expected_key_points": ["Separation of concerns", "Pydantic response filtering", "Reusable auth_service"],
          "reference_answer": "In app/routers/auth.py lines 15-32, token creation is delegated to auth_service to keep the router thin and reusable, while TokenResponse enforces a strict Pydantic contract so sensitive fields like hashed_password are never serialized."
        }}
      ]
    }}
  ],
  "summary": {{
    "overall_alignment": "strong",
    "alignment_score": 0.85,
    "narrative": "2-4 sentence summary for the mentor.",
    "outcome_evaluation": [
      {{
        "stated_outcome": "Exact outcome string",
        "status": "met",
        "evidence": "File path and implementation evidence",
        "gap": null
      }}
    ],
    "strengths": ["Clean modular architecture", "Proper error handling"],
    "gaps": ["Missing automated unit tests"]
  }}
}}
"""

    def _parse_json_text(self, raw_text: str) -> dict:
        cleaned = (raw_text or "").strip()
        cleaned = re.sub(
            r"^```(?:json)?\s*|\s*```$", "", cleaned, flags=re.IGNORECASE | re.DOTALL
        ).strip()
        parsed = json.loads(cleaned)
        if isinstance(parsed, list):
            return parsed[0] if parsed and isinstance(parsed[0], dict) else {}
        return parsed if isinstance(parsed, dict) else {}

    def _call_provider_json(self, prompt: str, system_prompt: str = "") -> tuple[dict, int]:
        self._ensure_initialized()
        provider = os.getenv("LLM_PROVIDER", "gemini").lower()

        if provider == "gemini":
            try:
                return self._call_gemini(prompt)
            except Exception as gemini_err:
                if os.getenv("GROQ_API_KEY", "").strip():
                    return self._call_groq(prompt, system_prompt)
                raise gemini_err
        elif provider == "anthropic":
            return self._call_anthropic(prompt)
        elif provider == "openai":
            return self._call_openai(prompt)
        elif provider == "groq":
            return self._call_groq(prompt, system_prompt)
        else:
            raise ValueError(f"Unsupported LLM provider: {provider}")

    def evaluate(self, context: ProjectContext, parsed_outcomes: List[str]) -> tuple[dict, int]:
        catalog_info = self._load_catalog()
        target_questions = 2  # Strictly fixed to 2 questions per skill
        llm_context = context.metadata.get("llm_context", {})
        prompt = self._build_prompt(llm_context, catalog_info, parsed_outcomes, target_questions)
        return self._call_provider_json(
            prompt,
            system_prompt=(
                "You are a software engineering evaluator. Return only valid JSON with "
                "suggested_skills, evaluation_report_skills (including reference_answer, file_reference, line_reference), and summary."
            ),
        )

    def grade_interview_answers(
        self, project_title: str, qa_items: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Compare every student answer against the AI-generated reference_answer & expected_key_points
        stored in DB, returning per-question score (0-100), verdict, comparison_feedback,
        matched_points, and missing_points.
        """
        if not qa_items:
            return []

        payload_items = [
            {
                "question_id": q["id"],
                "skill_name": q.get("skill_name", ""),
                "question_focus": q.get("question_focus", "conceptual"),
                "file_reference": q.get("file_reference"),
                "line_reference": q.get("line_reference"),
                "question_text": q.get("question_text", ""),
                "reference_answer": q.get("reference_answer", ""),
                "expected_key_points": q.get("expected_key_points", []),
                "student_answer": q.get("student_answer", ""),
            }
            for q in qa_items
        ]

        prompt = f"""
You are an expert technical interviewer grading a student's defense of their project "{project_title}".
For each item below, compare the STUDENT'S ANSWER against the pre-generated AI REFERENCE ANSWER and EXPECTED KEY POINTS.

ITEMS TO GRADE:
{json.dumps(payload_items, indent=2)}

GRADING RULES:
1. If student_answer is empty, meaningless, or says "I don't know", give score 0 and verdict "weak".
2. Score 0 to 100 fairly based on technical accuracy, understanding of why/how the code works, and coverage of the expected key points compared to the reference answer.
   - 75-100: "strong"
   - 45-74: "partial"
   - 0-44: "weak"
3. Write concise comparison_feedback (1-3 sentences) directly contrasting what the student explained vs the reference answer.
4. List matched_points and missing_points clearly.

Return ONLY valid JSON matching:
{{
  "grades": [
    {{
      "question_id": "q-1",
      "score": 85,
      "verdict": "strong",
      "comparison_feedback": "The student accurately explained ...",
      "matched_points": ["Point A"],
      "missing_points": ["Point B"]
    }}
  ]
}}
"""
        try:
            raw, _ = self._call_provider_json(
                prompt,
                system_prompt="You are a strict yet fair software engineering interviewer. Return ONLY valid JSON with key 'grades'.",
            )
            grades_list = raw.get("grades", []) if isinstance(raw, dict) else []
            grade_map = {
                str(g.get("question_id")): g
                for g in grades_list
                if isinstance(g, dict) and g.get("question_id")
            }
        except Exception:
            grade_map = {}

        # Merge results with deterministic fallback if LLM missed any item
        graded: List[Dict[str, Any]] = []
        for q in qa_items:
            qid = q["id"]
            student_ans = (q.get("student_answer") or "").strip()
            g = grade_map.get(qid)

            if not student_ans or len(student_ans) < 5:
                graded.append({
                    **q,
                    "score": 0,
                    "verdict": "weak",
                    "comparison_feedback": "No meaningful answer was provided for this verification question.",
                    "matched_points": [],
                    "missing_points": q.get("expected_key_points", []),
                })
                continue

            if g:
                try:
                    sc = max(0, min(100, int(float(g.get("score", 50)))))
                except (TypeError, ValueError):
                    sc = 50
                verdict = str(g.get("verdict") or ("strong" if sc >= 75 else "partial" if sc >= 45 else "weak"))
                graded.append({
                    **q,
                    "score": sc,
                    "verdict": verdict,
                    "comparison_feedback": str(g.get("comparison_feedback") or "Answer evaluated against reference solution."),
                    "matched_points": [str(x) for x in (g.get("matched_points") or [])],
                    "missing_points": [str(x) for x in (g.get("missing_points") or [])],
                })
            else:
                # Keyword fallback if LLM unavailable
                kps = q.get("expected_key_points", [])
                lowered = student_ans.lower()
                matched = [kp for kp in kps if any(w in lowered for w in kp.lower().split() if len(w) > 3)]
                missing = [kp for kp in kps if kp not in matched]
                ratio = (len(matched) / len(kps)) if kps else (0.7 if len(student_ans) > 40 else 0.4)
                sc = min(100, max(20, int(round(ratio * 100))))
                verdict = "strong" if sc >= 75 else "partial" if sc >= 45 else "weak"
                graded.append({
                    **q,
                    "score": sc,
                    "verdict": verdict,
                    "comparison_feedback": "Evaluated key concept coverage against the AI reference answer.",
                    "matched_points": matched,
                    "missing_points": missing,
                })

        return graded

    def _call_gemini(self, prompt: str) -> tuple[dict, int]:
        try:
            import google.generativeai as genai  # type: ignore

            genai.configure(api_key=self.client)
            model = genai.GenerativeModel(
                model_name=self.model,
                generation_config={"response_mime_type": "application/json"},
            )
            response = model.generate_content(prompt)
            result = self._parse_json_text(response.text)
            tokens_used = getattr(response.usage_metadata, "total_token_count", 2000)
            return result, tokens_used
        except ImportError:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.client}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json"},
            }
            with httpx.Client(timeout=90.0, verify=self._verify_ssl()) as client:
                resp = client.post(url, json=payload)
            if resp.status_code != 200:
                raise RuntimeError(f"Gemini API returned {resp.status_code}: {resp.text}")
            resp_data = resp.json()
            raw_text = resp_data["candidates"][0]["content"]["parts"][0]["text"]
            result = self._parse_json_text(raw_text)
            tokens_used = resp_data.get("usageMetadata", {}).get("totalTokenCount", 2000)
            return result, tokens_used

    def _call_anthropic(self, prompt: str) -> tuple[dict, int]:
        response = self.client.messages.create(
            model=self.model,
            max_tokens=8192,
            messages=[{"role": "user", "content": prompt}],
        )
        raw = response.content[0].text
        result = self._parse_json_text(raw)
        tokens_used = response.usage.input_tokens + response.usage.output_tokens
        return result, tokens_used

    def _call_openai(self, prompt: str) -> tuple[dict, int]:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY environment variable is not set.")
        payload = {
            "model": self.model,
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
        }
        with httpx.Client(timeout=60.0, verify=self._verify_ssl()) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                json=payload,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            )
        resp.raise_for_status()
        resp_data = resp.json()
        result = self._parse_json_text(resp_data["choices"][0]["message"]["content"])
        tokens_used = resp_data.get("usage", {}).get("total_tokens", 2000)
        return result, tokens_used

    def _call_groq(self, prompt: str, system_prompt: str = "") -> tuple[dict, int]:
        groq_key = os.getenv("GROQ_API_KEY")
        if not groq_key:
            raise ValueError("GROQ_API_KEY environment variable is not set.")
        sys_msg = system_prompt or (
            "You are a software engineering evaluator. Return only valid JSON."
        )
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": sys_msg},
                {"role": "user", "content": prompt},
            ],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
        }
        with httpx.Client(timeout=60.0, verify=self._verify_ssl()) as client:
            resp = client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                json=payload,
                headers={
                    "Authorization": f"Bearer {groq_key}",
                    "Content-Type": "application/json",
                },
            )
        if resp.status_code != 200:
            raise RuntimeError(f"Groq API failed with status {resp.status_code}: {resp.text}")
        resp_data = resp.json()
        result = self._parse_json_text(resp_data["choices"][0]["message"]["content"])
        tokens_used = (
            resp_data.get("usage", {}).get("prompt_tokens", 1000)
            + resp_data.get("usage", {}).get("completion_tokens", 1000)
        )
        return result, tokens_used
