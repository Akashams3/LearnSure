from pydantic import BaseModel, Field
from typing import List, Optional


class SuggestedSkill(BaseModel):
    skill_id: str
    skill_name: str
    confidence: float
    rationale: str
    proof_examples: List[str] = Field(default_factory=list)


class Question(BaseModel):
    id: Optional[str] = None
    question_text: str
    question_focus: str
    file_reference: Optional[str] = None
    line_reference: Optional[str] = None
    code_snippet: Optional[str] = None
    expected_key_points: List[str] = Field(default_factory=list)
    reference_answer: Optional[str] = None


class SkillEvaluation(BaseModel):
    skill_name: str
    proof_examples: List[str] = Field(default_factory=list)
    questions: List[Question]


class OutcomeEvaluation(BaseModel):
    stated_outcome: str
    status: str
    evidence: Optional[str] = None
    gap: Optional[str] = None


class Summary(BaseModel):
    overall_alignment: str
    alignment_score: float
    narrative: str
    outcome_evaluation: List[OutcomeEvaluation]
    strengths: List[str]
    gaps: List[str]


class Metadata(BaseModel):
    files_analyzed: int
    extraction_time_ms: int
    model_tokens_used: int


class EvaluationReport(BaseModel):
    skills: List[SkillEvaluation]
    summary: Summary
    metadata: Metadata


class InterviewQuestionPrompt(BaseModel):
    """Safe question payload sent to the student BEFORE they answer (no reference_answer leaked)."""
    id: str
    skill_name: str
    question_focus: str
    file_reference: Optional[str] = None
    line_reference: Optional[str] = None
    code_snippet: Optional[str] = None
    question_text: str


class InterviewQAItem(BaseModel):
    id: str
    skill_name: str
    question_focus: str
    file_reference: Optional[str] = None
    line_reference: Optional[str] = None
    code_snippet: Optional[str] = None
    question_text: str
    expected_key_points: List[str] = Field(default_factory=list)
    reference_answer: str = ""
    student_answer: str = ""
    score: int = 0
    verdict: str = "pending"
    comparison_feedback: str = ""
    matched_points: List[str] = Field(default_factory=list)
    missing_points: List[str] = Field(default_factory=list)


class InterviewAnswerInput(BaseModel):
    question_id: str
    student_answer: str = ""


class InterviewSubmitRequest(BaseModel):
    answers: List[InterviewAnswerInput]
    proctoring_violations: int = 0
    forced_violation: bool = False


class AnalyzeSubmissionResponse(BaseModel):
    id: Optional[str] = None
    is_final: bool = False
    passed: bool = False
    alignment_score: float = 0.0
    interview_status: str = "pending"
    interview_score: float = 0.0
    proctoring_violations: int = 0
    questions_generated_at: Optional[str] = None
    interview_available_until: Optional[str] = None
    interview_seconds_remaining: int = 0
    analysis_error: Optional[str] = None
    within_deadline: bool = True
    assigned_tech_stack: List[str] = Field(default_factory=list)
    project_title: str
    project_summary: dict = Field(default_factory=dict)
    interview_questions: List[InterviewQuestionPrompt] = Field(default_factory=list)
    suggested_skills: List[SuggestedSkill] = Field(default_factory=list)
    evaluation_report: Optional[EvaluationReport] = None
    interview_qa: List[InterviewQAItem] = Field(default_factory=list)
    project_statistics: dict = Field(default_factory=dict)
    processing_time_ms: int
