from datetime import date, datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    emoji: str = Field(default="✅", max_length=32)
    color: str = Field(default="#4f46e5", max_length=32)
    type: Literal["check", "count", "timer"] = "check"
    target: int = Field(default=1, ge=1)
    unit: str | None = Field(default=None, max_length=64)
    schedule: Any = "daily"


class HabitPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    emoji: str | None = Field(default=None, max_length=32)
    color: str | None = Field(default=None, max_length=32)
    type: Literal["check", "count", "timer"] | None = None
    target: int | None = Field(default=None, ge=1)
    unit: str | None = Field(default=None, max_length=64)
    schedule: Any = None


class HabitEntrySet(BaseModel):
    value: float = Field(ge=0)


class HabitNoteSet(BaseModel):
    note: str | None = None


class HabitEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    habit_id: UUID
    entry_date: date
    value: float
    note: str | None


class HabitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    emoji: str
    color: str
    type: Literal["check", "count", "timer"]
    target: int
    unit: str | None
    schedule: Any
    created_at: datetime
    entries: list[HabitEntryResponse] = Field(default_factory=list)
