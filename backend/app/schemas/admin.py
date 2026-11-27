"""Typed Pydantic validation schemas for Admin Portal API endpoints."""

from typing import Any, List, Optional, Union
from pydantic import BaseModel, ConfigDict, Field


class _AdminBaseSchema(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)


class TopicCreateSchema(_AdminBaseSchema):
    id: Optional[str] = None
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    category: str = "General Computing"
    difficulty: str = "All Levels"
    totalLessons: Optional[int] = None
    total_lessons: Optional[int] = None
    totalDays: Optional[int] = Field(default=None, ge=1, le=60)
    total_days: Optional[int] = Field(default=None, ge=1, le=60)
    finalProjectTitle: Optional[str] = None
    final_project_title: Optional[str] = None
    finalProjectDescription: Optional[str] = None
    final_project_description: Optional[str] = None
    finalProjectOutcomes: Optional[Union[str, List[str]]] = None
    final_project_outcomes: Optional[Union[str, List[str]]] = None


class TopicUpdateSchema(_AdminBaseSchema):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    difficulty: Optional[str] = None
    totalLessons: Optional[int] = None
    total_lessons: Optional[int] = None
    totalDays: Optional[int] = Field(default=None, ge=1, le=60)
    total_days: Optional[int] = Field(default=None, ge=1, le=60)
    finalProjectTitle: Optional[str] = None
    final_project_title: Optional[str] = None
    finalProjectDescription: Optional[str] = None
    final_project_description: Optional[str] = None
    finalProjectOutcomes: Optional[Union[str, List[str]]] = None
    final_project_outcomes: Optional[Union[str, List[str]]] = None


class LessonCreateSchema(_AdminBaseSchema):
    id: Optional[str] = None
    topicId: Optional[str] = None
    topic_id: Optional[str] = None
    title: str = Field(default="New Lesson", min_length=1, max_length=200)
    difficulty: str = "Beginner"
    summary: str = ""
    content: str = "# New Lesson Content"
    keyTakeaways: Optional[List[str]] = None
    key_takeaways: Optional[List[str]] = None
    orderIndex: Optional[int] = None
    order_index: Optional[int] = None


class LessonUpdateSchema(_AdminBaseSchema):
    topicId: Optional[str] = None
    topic_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    difficulty: Optional[str] = None
    summary: Optional[str] = None
    content: Optional[str] = None
    keyTakeaways: Optional[List[str]] = None
    key_takeaways: Optional[List[str]] = None


class StudyModuleUpdateSchema(_AdminBaseSchema):
    id: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    estimatedMinutes: Optional[int] = None
    difficulty: Optional[str] = None
    practiceGoal: Optional[str] = None
    completed: Optional[bool] = None


class StudyPlanUpdateSchema(_AdminBaseSchema):
    planTitle: Optional[str] = None
    topic: Optional[str] = None
    summary: Optional[str] = None
    totalDays: Optional[int] = Field(default=None, ge=1, le=60)
    modules: Optional[List[StudyModuleUpdateSchema]] = None


class AssignProjectSchema(_AdminBaseSchema):
    studentId: Optional[str] = None
    student_id: Optional[str] = None
    topic: Optional[str] = None
    projectName: Optional[str] = None
    project_name: Optional[str] = None
    problemStatement: Optional[str] = None
    problem_statement: Optional[str] = None
    techStack: Optional[Union[str, List[Any]]] = None
    tech_stack: Optional[Union[str, List[Any]]] = None
    expectedOutcomes: Optional[Union[str, List[Any]]] = None
    expected_outcomes: Optional[Union[str, List[Any]]] = None
    durationDays: Optional[int] = Field(default=7, ge=1, le=30)
    duration_days: Optional[int] = Field(default=7, ge=1, le=30)
