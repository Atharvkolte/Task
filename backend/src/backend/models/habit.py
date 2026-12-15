import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.db.base import Base


class Habit(Base):
    __tablename__ = "habits"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    emoji: Mapped[str] = mapped_column(String(32), nullable=False, default="✅", server_default="✅")
    color: Mapped[str] = mapped_column(String(32), nullable=False, default="#4f46e5", server_default="#4f46e5")
    type: Mapped[str] = mapped_column(String(16), nullable=False, default="check", server_default="check")
    target: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    unit: Mapped[str | None] = mapped_column(String(64), nullable=True)
    schedule: Mapped[Any] = mapped_column(JSONB, nullable=False, default="daily", server_default='"daily"')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    entries: Mapped[list["HabitEntry"]] = relationship(back_populates="habit", cascade="all, delete-orphan", passive_deletes=True)


class HabitEntry(Base):
    __tablename__ = "habit_entries"
    __table_args__ = (UniqueConstraint("habit_id", "entry_date"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    habit_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("habits.id", ondelete="CASCADE"), nullable=False, index=True)
    entry_date: Mapped[date] = mapped_column(Date, nullable=False)
    value: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0, server_default="0")
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    habit: Mapped[Habit] = relationship(back_populates="entries")
