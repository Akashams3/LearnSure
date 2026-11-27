from typing import Optional
from datetime import datetime, date
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class StudentBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    topic: Optional[str] = "Computer Science"
    goal: Optional[str] = "Practical application and technical confidence"
    daily_minutes: Optional[int] = Field(default=30, alias="dailyMinutes")
    level: Optional[str] = "Beginner"
    role: Optional[str] = "student"

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class StudentRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=4)
    topic: Optional[str] = "Computer Science"
    goal: Optional[str] = "Practical application and technical confidence"
    daily_minutes: Optional[int] = Field(default=30, alias="dailyMinutes")
    level: Optional[str] = "Beginner"
    role: Optional[str] = "student"

    model_config = ConfigDict(populate_by_name=True)


class StudentLogin(BaseModel):
    email: EmailStr
    password: str


class StudentProfileResponse(BaseModel):
    id: str
    name: str
    email: str
    topic: str
    goal: str
    daily_minutes: int = Field(alias="dailyMinutes")
    level: str
    role: str = "student"
    streak_days: int = Field(alias="streakDays")
    last_active_date: str = Field(alias="lastActiveDate")
    created_at: str = Field(alias="createdAt")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class StudentUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    topic: Optional[str] = None
    goal: Optional[str] = None
    daily_minutes: Optional[int] = Field(default=None, alias="dailyMinutes")
    level: Optional[str] = None
    role: Optional[str] = None
    password: Optional[str] = None

    model_config = ConfigDict(populate_by_name=True)


class StudentPreferenceSchema(BaseModel):
    topic: Optional[str] = "Computer Science"
    goal: Optional[str] = "Practical application and technical confidence"
    daily_minutes: Optional[int] = Field(default=30, alias="dailyMinutes")
    preferred_difficulty: Optional[str] = Field(default="Beginner", alias="preferredDifficulty")
    reminder_notifications: Optional[bool] = Field(default=True, alias="reminderNotifications")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student: StudentProfileResponse
