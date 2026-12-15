from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status

from backend.core.deps import CurrentUser, DbSession
from backend.schemas.todo import TaskResponse
from backend.services.todo_service import list_tasks

router = APIRouter(prefix="/calendar", tags=["calendar"])


@router.get("", response_model=list[TaskResponse], summary="Get the current user's tasks in a calendar date range")
async def get_calendar_tasks(
    db: DbSession,
    current_user: CurrentUser,
    from_date: Annotated[date, Query(alias="from")],
    to_date: Annotated[date, Query(alias="to")],
):
    if from_date > to_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="from must be on or before to",
        )
    return await list_tasks(
        db,
        user_id=current_user.id,
        from_date=from_date,
        to_date=to_date,
    )
