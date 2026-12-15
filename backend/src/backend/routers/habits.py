from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from backend.core.deps import CsrfProtected, CurrentUser, DbSession
from backend.schemas.habit import (
    HabitCreate,
    HabitEntryResponse,
    HabitEntrySet,
    HabitNoteSet,
    HabitPatch,
    HabitResponse,
)
from backend.services import habit_service

router = APIRouter(prefix="/habits", tags=["habits"])


@router.get("", response_model=list[HabitResponse], summary="List habits, optionally with entries in a date window")
async def get_habits(
    db: DbSession,
    current_user: CurrentUser,
    from_date: Annotated[date | None, Query(alias="from")] = None,
    to_date: Annotated[date | None, Query(alias="to")] = None,
):
    return await habit_service.list_habits(
        db, user_id=current_user.id, from_date=from_date, to_date=to_date
    )


@router.post("", response_model=HabitResponse, status_code=status.HTTP_201_CREATED, dependencies=[CsrfProtected])
async def post_habit(payload: HabitCreate, db: DbSession, current_user: CurrentUser):
    return await habit_service.create_habit(db, user_id=current_user.id, payload=payload)


@router.patch("/{habit_id}", response_model=HabitResponse, dependencies=[CsrfProtected])
async def patch_habit(habit_id: UUID, payload: HabitPatch, db: DbSession, current_user: CurrentUser):
    return await habit_service.update_habit(
        db, user_id=current_user.id, habit_id=habit_id, payload=payload
    )


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[CsrfProtected])
async def remove_habit(habit_id: UUID, db: DbSession, current_user: CurrentUser):
    await habit_service.delete_habit(db, user_id=current_user.id, habit_id=habit_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put(
    "/{habit_id}/entries/{entry_date}",
    response_model=HabitEntryResponse,
    dependencies=[CsrfProtected],
)
async def put_entry(
    habit_id: UUID,
    entry_date: date,
    payload: HabitEntrySet,
    db: DbSession,
    current_user: CurrentUser,
):
    return await habit_service.set_entry(
        db,
        user_id=current_user.id,
        habit_id=habit_id,
        entry_date=entry_date,
        value=payload.value,
    )


@router.put(
    "/{habit_id}/entries/{entry_date}/note",
    response_model=HabitEntryResponse,
    dependencies=[CsrfProtected],
)
async def put_entry_note(
    habit_id: UUID,
    entry_date: date,
    payload: HabitNoteSet,
    db: DbSession,
    current_user: CurrentUser,
):
    return await habit_service.set_note(
        db,
        user_id=current_user.id,
        habit_id=habit_id,
        entry_date=entry_date,
        note=payload.note,
    )
