from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from backend.core.deps import CsrfProtected, CurrentUser, DbSession
from backend.schemas.todo import (
    ListCreate,
    ListPatch,
    ListResponse,
    SubtaskCreate,
    SubtaskPatch,
    SubtaskResponse,
    TaskCreate,
    TaskPatch,
    TaskResponse,
)
from backend.services import todo_service

router = APIRouter(tags=["todo"])


@router.get("/lists", response_model=list[ListResponse], summary="List the current user's task lists")
async def get_lists(db: DbSession, current_user: CurrentUser):
    return await todo_service.list_lists(db, user_id=current_user.id)


@router.post("/lists", response_model=ListResponse, status_code=status.HTTP_201_CREATED, dependencies=[CsrfProtected])
async def post_list(payload: ListCreate, db: DbSession, current_user: CurrentUser):
    return await todo_service.create_list(db, user_id=current_user.id, payload=payload)


@router.patch("/lists/{list_id}", response_model=ListResponse, dependencies=[CsrfProtected])
async def patch_list(list_id: UUID, payload: ListPatch, db: DbSession, current_user: CurrentUser):
    return await todo_service.update_list(db, user_id=current_user.id, list_id=list_id, payload=payload)


@router.delete("/lists/{list_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[CsrfProtected])
async def remove_list(list_id: UUID, db: DbSession, current_user: CurrentUser):
    await todo_service.delete_list(db, user_id=current_user.id, list_id=list_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/lists/{list_id}/toggle-all", response_model=list[TaskResponse], dependencies=[CsrfProtected])
async def post_toggle_all(list_id: UUID, db: DbSession, current_user: CurrentUser):
    return await todo_service.toggle_list_completion(db, user_id=current_user.id, list_id=list_id)


@router.get("/tasks", response_model=list[TaskResponse], summary="List tasks with optional filters")
async def get_tasks(
    db: DbSession,
    current_user: CurrentUser,
    list_id: UUID | None = None,
    completed: bool | None = None,
    from_date: Annotated[date | None, Query(alias="from")] = None,
    to_date: Annotated[date | None, Query(alias="to")] = None,
):
    return await todo_service.list_tasks(
        db,
        user_id=current_user.id,
        list_id=list_id,
        completed=completed,
        from_date=from_date,
        to_date=to_date,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED, dependencies=[CsrfProtected])
async def post_task(payload: TaskCreate, db: DbSession, current_user: CurrentUser):
    return await todo_service.create_task(db, user_id=current_user.id, payload=payload)


@router.delete("/tasks/completed", summary="Delete all completed tasks", dependencies=[CsrfProtected])
async def remove_completed_tasks(db: DbSession, current_user: CurrentUser) -> dict[str, int]:
    deleted = await todo_service.delete_completed_tasks(db, user_id=current_user.id)
    return {"deleted": deleted}


@router.post("/tasks/{task_id}/toggle", response_model=TaskResponse, dependencies=[CsrfProtected])
async def post_toggle_task(task_id: UUID, db: DbSession, current_user: CurrentUser):
    return await todo_service.toggle_task(db, user_id=current_user.id, task_id=task_id)


@router.patch("/tasks/{task_id}", response_model=TaskResponse, dependencies=[CsrfProtected])
async def patch_task(task_id: UUID, payload: TaskPatch, db: DbSession, current_user: CurrentUser):
    return await todo_service.update_task(db, user_id=current_user.id, task_id=task_id, payload=payload)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[CsrfProtected])
async def remove_task(task_id: UUID, db: DbSession, current_user: CurrentUser):
    await todo_service.delete_task(db, user_id=current_user.id, task_id=task_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/tasks/{task_id}/subtasks", response_model=SubtaskResponse, status_code=status.HTTP_201_CREATED, dependencies=[CsrfProtected])
async def post_subtask(task_id: UUID, payload: SubtaskCreate, db: DbSession, current_user: CurrentUser):
    return await todo_service.create_subtask(db, user_id=current_user.id, task_id=task_id, payload=payload)


@router.patch("/tasks/{task_id}/subtasks/{subtask_id}", response_model=SubtaskResponse, dependencies=[CsrfProtected])
async def patch_subtask(task_id: UUID, subtask_id: UUID, payload: SubtaskPatch, db: DbSession, current_user: CurrentUser):
    return await todo_service.update_subtask(
        db, user_id=current_user.id, task_id=task_id, subtask_id=subtask_id, payload=payload
    )
