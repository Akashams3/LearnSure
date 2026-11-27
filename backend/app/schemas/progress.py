from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class ActivityEntryResponse(BaseModel):
    id: str
    date_iso: str = Field(alias="dateISO")
    timestamp: str
    type: str  # placement, module, quiz, tutor
    title: str
    detail: str
    minutes: int
    score_percentage: Optional[float] = Field(default=None, alias="scorePercentage")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class DayActivity(BaseModel):
    day_label: str = Field(alias="dayLabel")
    date_iso: str = Field(alias="dateISO")
    minutes: int

    model_config = ConfigDict(populate_by_name=True)


class StudentProgressResponse(BaseModel):
    streak_days: int = Field(alias="streakDays")
    last_active_date: str = Field(alias="lastActiveDate")
    level: str
    total_minutes_learned: int = Field(alias="totalMinutesLearned")
    modules_completed: int = Field(alias="modulesCompleted")
    quizzes_completed: int = Field(alias="quizzesCompleted")
    average_score: float = Field(alias="averageScore")
    activity_log: List[ActivityEntryResponse] = Field(default_factory=list, alias="activityLog")
    last_7_days: List[DayActivity] = Field(default_factory=list, alias="last7Days")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)
