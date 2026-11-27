from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class StudyModuleBase(BaseModel):
    id: Optional[str] = None
    day: int
    title: str
    description: str
    estimated_minutes: int = Field(default=30, alias="estimatedMinutes")
    difficulty: str = "Beginner"
    key_concepts: List[str] = Field(default_factory=list, alias="keyConcepts")
    practice_goal: str = Field(alias="practiceGoal")
    completed: bool = False
    completed_at: Optional[str] = Field(default=None, alias="completedAt")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class StudyModuleCreate(BaseModel):
    id: Optional[str] = None
    day: int
    title: str
    description: str
    estimated_minutes: int = Field(default=30, alias="estimatedMinutes")
    difficulty: str = "Beginner"
    key_concepts: List[str] = Field(default_factory=list, alias="keyConcepts")
    practice_goal: str = Field(alias="practiceGoal")
    completed: bool = False
    completed_at: Optional[str] = Field(default=None, alias="completedAt")

    model_config = ConfigDict(populate_by_name=True)


class StudyModuleResponse(StudyModuleBase):
    id: str


class StudyPlanBase(BaseModel):
    plan_title: str = Field(alias="planTitle")
    summary: str
    total_days: int = Field(default=7, alias="totalDays")
    topic: Optional[str] = "Computer Science"

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class StudyPlanCreate(BaseModel):
    plan_title: str = Field(alias="planTitle")
    summary: str
    total_days: int = Field(default=7, alias="totalDays")
    topic: Optional[str] = "Computer Science"
    modules: List[StudyModuleCreate]

    model_config = ConfigDict(populate_by_name=True)


class StudyPlanResponse(BaseModel):
    id: str
    plan_title: str = Field(alias="planTitle")
    summary: str
    total_days: int = Field(alias="totalDays")
    topic: Optional[str] = None
    generated_at: str = Field(alias="generatedAt")
    modules: List[StudyModuleResponse]

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class TaskStatusUpdate(BaseModel):
    completed: bool = True
