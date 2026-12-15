from __future__ import annotations

from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from backend.models.habit import Habit, HabitEntry
from backend.schemas.habit import HabitCreate, HabitPatch


def _not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")


def _invalid(message: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=message)


async def list_habits(
    db: AsyncSession,
    *,
    user_id: UUID,
    from_date: date | None = None,
    to_date: date | None = None,
) -> list[Habit]:
    if from_date is not None and to_date is not None and from_date > to_date:
        raise _invalid("from must be on or before to")
    entry_filters = []
    if from_date is not None:
        entry_filters.append(HabitEntry.entry_date >= from_date)
    if to_date is not None:
        entry_filters.append(HabitEntry.entry_date <= to_date)
    entry_relationship = Habit.entries.and_(*entry_filters) if entry_filters else Habit.entries
    result = await db.execute(
        select(Habit)
        .options(selectinload(entry_relationship))
        .where(Habit.user_id == user_id)
        .order_by(Habit.created_at, Habit.id)
    )
    return list(result.scalars().unique().all())


async def create_habit(db: AsyncSession, *, user_id: UUID, payload: HabitCreate) -> Habit:
    values = payload.model_dump()
    values["name"] = payload.name.strip()
    if not values["name"]:
        raise _invalid("name cannot be empty")
    habit = Habit(user_id=user_id, **values)
    db.add(habit)
    await db.commit()
    return await get_habit(db, user_id=user_id, habit_id=habit.id)


async def get_habit(db: AsyncSession, *, user_id: UUID, habit_id: UUID) -> Habit:
    result = await db.execute(
        select(Habit)
        .options(selectinload(Habit.entries))
        .where(Habit.id == habit_id, Habit.user_id == user_id)
    )
    habit = result.scalar_one_or_none()
    if habit is None:
        raise _not_found()
    return habit


async def update_habit(
    db: AsyncSession,
    *,
    user_id: UUID,
    habit_id: UUID,
    payload: HabitPatch,
) -> Habit:
    habit = await db.scalar(select(Habit).where(Habit.id == habit_id, Habit.user_id == user_id))
    if habit is None:
        raise _not_found()
    changes = payload.model_dump(exclude_unset=True)
    for key in ("name", "emoji", "color", "type", "target", "schedule"):
        if key in changes and changes[key] is None:
            raise _invalid(f"{key} cannot be null")
    for key, value in changes.items():
        if key == "name":
            value = value.strip()
            if not value:
                raise _invalid("name cannot be empty")
        setattr(habit, key, value)
    await db.commit()
    return await get_habit(db, user_id=user_id, habit_id=habit_id)


async def delete_habit(db: AsyncSession, *, user_id: UUID, habit_id: UUID) -> None:
    habit = await db.scalar(select(Habit).where(Habit.id == habit_id, Habit.user_id == user_id))
    if habit is None:
        raise _not_found()
    await db.delete(habit)
    await db.commit()


async def set_entry(
    db: AsyncSession,
    *,
    user_id: UUID,
    habit_id: UUID,
    entry_date: date,
    value: float,
) -> HabitEntry:
    owned_id = await db.scalar(select(Habit.id).where(Habit.id == habit_id, Habit.user_id == user_id))
    if owned_id is None:
        raise _not_found()
    statement = insert(HabitEntry).values(
        habit_id=habit_id, entry_date=entry_date, value=value, note=None
    )
    statement = statement.on_conflict_do_update(
        index_elements=[HabitEntry.habit_id, HabitEntry.entry_date],
        set_={"value": value},
    )
    await db.execute(statement)
    await db.commit()
    return await get_entry(db, user_id=user_id, habit_id=habit_id, entry_date=entry_date)


async def set_note(
    db: AsyncSession,
    *,
    user_id: UUID,
    habit_id: UUID,
    entry_date: date,
    note: str | None,
) -> HabitEntry:
    owned_id = await db.scalar(select(Habit.id).where(Habit.id == habit_id, Habit.user_id == user_id))
    if owned_id is None:
        raise _not_found()
    statement = insert(HabitEntry).values(
        habit_id=habit_id, entry_date=entry_date, value=0, note=note
    )
    statement = statement.on_conflict_do_update(
        index_elements=[HabitEntry.habit_id, HabitEntry.entry_date],
        set_={"note": note},
    )
    await db.execute(statement)
    await db.commit()
    return await get_entry(db, user_id=user_id, habit_id=habit_id, entry_date=entry_date)


async def get_entry(
    db: AsyncSession,
    *,
    user_id: UUID,
    habit_id: UUID,
    entry_date: date,
) -> HabitEntry:
    result = await db.execute(
        select(HabitEntry)
        .join(Habit, HabitEntry.habit_id == Habit.id)
        .where(
            HabitEntry.habit_id == habit_id,
            HabitEntry.entry_date == entry_date,
            Habit.user_id == user_id,
        )
    )
    entry = result.scalar_one_or_none()
    if entry is None:
        raise _not_found()
    return entry
