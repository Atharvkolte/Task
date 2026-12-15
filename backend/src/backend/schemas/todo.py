from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ListCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class ListPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    position: int | None = Field(default=None, ge=0)


class ListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    position: int


class SubtaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)


class SubtaskPatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=500)
    done: bool | None = None
    position: int | None = Field(default=None, ge=0)


class SubtaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    title: str
    done: bool
    position: int


class TaskCreate(BaseModel):
    list_id: UUID
    title: str = Field(min_length=1, max_length=500)
    description: str | None = None
    completed: bool = False
    starred: bool = False
    due_date: date | None = None
    reminder_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=0)
    reminded: bool = False
    repeat: str | None = Field(default=None, max_length=64)

    @field_validator("reminder_at")
    @classmethod
    def reminder_must_include_timezone(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.utcoffset() is None:
            raise ValueError("reminder_at must include a timezone offset")
        return value


class TaskPatch(BaseModel):
    list_id: UUID | None = None
    title: str | None = Field(default=None, min_length=1, max_length=500)
    description: str | None = None
    completed: bool | None = None
    starred: bool | None = None
    due_date: date | None = None
    reminder_at: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=0)
    reminded: bool | None = None
    repeat: str | None = Field(default=None, max_length=64)

    @field_validator("reminder_at")
    @classmethod
    def reminder_must_include_timezone(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.utcoffset() is None:
            raise ValueError("reminder_at must include a timezone offset")
        return value


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    list_id: UUID
    title: str
    description: str | None
    completed: bool
    starred: bool
    due_date: date | None
    reminder_at: datetime | None
    duration_minutes: int | None
    reminded: bool
    repeat: str | None
    created_at: datetime
    updated_at: datetime
    subtasks: list[SubtaskResponse] = Field(default_factory=list)
