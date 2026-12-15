from __future__ import annotations

from calendar import monthrange
from datetime import date, timedelta
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from backend.models.todo import Subtask, Task, TaskList
from backend.schemas.todo import ListCreate, ListPatch, SubtaskCreate, SubtaskPatch, TaskCreate, TaskPatch


def _not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")


def _invalid(message: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=message)


async def list_lists(db: AsyncSession, *, user_id: UUID) -> list[TaskList]:
    result = await db.execute(select(TaskList).where(TaskList.user_id == user_id).order_by(TaskList.position, TaskList.name))
    return list(result.scalars().all())


async def create_list(db: AsyncSession, *, user_id: UUID, payload: ListCreate) -> TaskList:
    name = payload.name.strip()
    if not name:
        raise _invalid("name cannot be empty")
    position = await db.scalar(select(func.coalesce(func.max(TaskList.position), -1)).where(TaskList.user_id == user_id))
    row = TaskList(user_id=user_id, name=name, position=(position or 0) + 1)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


async def update_list(db: AsyncSession, *, user_id: UUID, list_id: UUID, payload: ListPatch) -> TaskList:
    row = await db.scalar(select(TaskList).where(TaskList.id == list_id, TaskList.user_id == user_id))
    if row is None:
        raise _not_found()
    for key, value in payload.model_dump(exclude_unset=True).items():
        if key == "name" and value is None:
            raise _invalid("name cannot be null")
        if key == "name" and value is not None:
            value = value.strip()
            if not value:
                raise _invalid("name cannot be empty")
        if key == "position" and value is None:
            raise _invalid("position cannot be null")
        setattr(row, key, value)
    await db.commit()
    await db.refresh(row)
    return row


async def delete_list(db: AsyncSession, *, user_id: UUID, list_id: UUID) -> None:
    row = await db.scalar(select(TaskList).where(TaskList.id == list_id, TaskList.user_id == user_id))
    if row is None:
        raise _not_found()
    await db.delete(row)
    await db.commit()


def _task_query(user_id: UUID):
    return select(Task).options(selectinload(Task.subtasks)).where(Task.user_id == user_id)


async def list_tasks(
    db: AsyncSession,
    *,
    user_id: UUID,
    list_id: UUID | None = None,
    completed: bool | None = None,
    from_date: date | None = None,
    to_date: date | None = None,
) -> list[Task]:
    query = _task_query(user_id)
    if list_id is not None:
        query = query.where(Task.list_id == list_id)
    if completed is not None:
        query = query.where(Task.completed == completed)
    if from_date is not None:
        query = query.where(Task.due_date >= from_date)
    if to_date is not None:
        query = query.where(Task.due_date <= to_date)
    result = await db.execute(query.order_by(Task.created_at, Task.id))
    return list(result.scalars().unique().all())


async def get_task(db: AsyncSession, *, user_id: UUID, task_id: UUID) -> Task:
    row = await db.scalar(_task_query(user_id).where(Task.id == task_id))
    if row is None:
        raise _not_found()
    return row


async def create_task(db: AsyncSession, *, user_id: UUID, payload: TaskCreate) -> Task:
    title = payload.title.strip()
    if not title:
        raise _invalid("title cannot be empty")
    task_list = await db.scalar(select(TaskList.id).where(TaskList.id == payload.list_id, TaskList.user_id == user_id))
    if task_list is None:
        raise _not_found()
    values = payload.model_dump()
    values["title"] = title
    row = Task(user_id=user_id, **values)
    db.add(row)
    await db.commit()
    return await get_task(db, user_id=user_id, task_id=row.id)


async def update_task(db: AsyncSession, *, user_id: UUID, task_id: UUID, payload: TaskPatch) -> Task:
    row = await db.scalar(select(Task).where(Task.id == task_id, Task.user_id == user_id))
    if row is None:
        raise _not_found()
    changes = payload.model_dump(exclude_unset=True)
    for key in ("list_id", "title", "completed", "starred", "duration_minutes", "reminded"):
        if key in changes and changes[key] is None:
            raise _invalid(f"{key} cannot be null")
    if "list_id" in changes and changes["list_id"] is not None:
        owned = await db.scalar(select(TaskList.id).where(TaskList.id == changes["list_id"], TaskList.user_id == user_id))
        if owned is None:
            raise _not_found()
    for key, value in changes.items():
        if key == "title" and value is not None:
            value = value.strip()
            if not value:
                raise _invalid("title cannot be empty")
        setattr(row, key, value)
    await db.commit()
    return await get_task(db, user_id=user_id, task_id=task_id)


async def delete_task(db: AsyncSession, *, user_id: UUID, task_id: UUID) -> None:
    row = await db.scalar(select(Task).where(Task.id == task_id, Task.user_id == user_id))
    if row is None:
        raise _not_found()
    await db.delete(row)
    await db.commit()


def _next_due_date(current: date | None, repeat: str | None) -> date | None:
    if repeat not in {"daily", "weekdays", "weekly", "monthly", "yearly"}:
        return current
    base = current or date.today()
    if repeat == "daily":
        next_day = base + timedelta(days=1)
        today = date.today()
        while next_day <= today:
            next_day += timedelta(days=1)
        return next_day
    if repeat == "weekdays":
        next_day = base + timedelta(days=1)
        while next_day.weekday() >= 5:
            next_day += timedelta(days=1)
        return next_day
    if repeat == "weekly":
        return base + timedelta(days=7)
    year = base.year + (repeat == "yearly")
    month = base.month + (repeat == "monthly")
    if month > 12:
        year += 1
        month = 1
    day = min(base.day, monthrange(year, month)[1])
    return date(year, month, day)


async def toggle_task(db: AsyncSession, *, user_id: UUID, task_id: UUID) -> Task:
    row = await db.scalar(select(Task).where(Task.id == task_id, Task.user_id == user_id))
    if row is None:
        raise _not_found()
    if not row.completed and row.repeat and row.repeat != "none":
        row.due_date = _next_due_date(row.due_date, row.repeat)
        row.reminder_at = None
        row.reminded = False
    else:
        row.completed = not row.completed
    await db.commit()
    return await get_task(db, user_id=user_id, task_id=task_id)


async def delete_completed_tasks(db: AsyncSession, *, user_id: UUID) -> int:
    result = await db.execute(delete(Task).where(Task.user_id == user_id, Task.completed.is_(True)))
    await db.commit()
    return result.rowcount or 0


async def toggle_list_completion(db: AsyncSession, *, user_id: UUID, list_id: UUID) -> list[Task]:
    task_list = await db.scalar(select(TaskList.id).where(TaskList.id == list_id, TaskList.user_id == user_id))
    if task_list is None:
        raise _not_found()
    rows = list((await db.execute(select(Task).where(Task.list_id == list_id, Task.user_id == user_id))).scalars().all())
    all_completed = bool(rows) and all(row.completed for row in rows)
    for row in rows:
        row.completed = not all_completed
    await db.commit()
    return await list_tasks(db, user_id=user_id, list_id=list_id)


async def create_subtask(db: AsyncSession, *, user_id: UUID, task_id: UUID, payload: SubtaskCreate) -> Subtask:
    title = payload.title.strip()
    if not title:
        raise _invalid("title cannot be empty")
    task = await db.scalar(select(Task.id).where(Task.id == task_id, Task.user_id == user_id))
    if task is None:
        raise _not_found()
    position = await db.scalar(select(func.coalesce(func.max(Subtask.position), -1)).where(Subtask.task_id == task_id))
    row = Subtask(task_id=task_id, title=title, position=(position or 0) + 1)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


async def update_subtask(db: AsyncSession, *, user_id: UUID, task_id: UUID, subtask_id: UUID, payload: SubtaskPatch) -> Subtask:
    row = await db.scalar(
        select(Subtask).join(Task, Subtask.task_id == Task.id).where(
            Subtask.id == subtask_id, Subtask.task_id == task_id, Task.user_id == user_id
        )
    )
    if row is None:
        raise _not_found()
    changes = payload.model_dump(exclude_unset=True)
    for key in ("done", "position"):
        if key in changes and changes[key] is None:
            raise _invalid(f"{key} cannot be null")
    for key, value in changes.items():
        if key == "title" and value is None:
            raise _invalid("title cannot be null")
        if key == "title" and value is not None:
            value = value.strip()
            if not value:
                raise _invalid("title cannot be empty")
        setattr(row, key, value)
    await db.commit()
    await db.refresh(row)
    return row
