from __future__ import annotations

from datetime import date, timedelta
from uuid import uuid4

from fastapi.testclient import TestClient


def register(client: TestClient, label: str) -> None:
    csrf = client.get("/api/auth/csrf")
    token = csrf.json()["csrf_token"]
    response = client.post(
        "/api/auth/register",
        json={
            "name": label.title(),
            "email": f"{label}-{uuid4().hex}@example.com",
            "password": "password-123",
        },
        headers={"X-CSRF-Token": token},
    )
    assert response.status_code == 201, response.text
    assert response.json()["user"]["name"] == label.title()


def csrf_headers(client: TestClient) -> dict[str, str]:
    token = client.get("/api/auth/csrf").json()["csrf_token"]
    return {"X-CSRF-Token": token}


def test_todo_crud_filters_repeats_and_calendar(client: TestClient) -> None:
    register(client, "todo")
    headers = csrf_headers(client)
    lists = client.get("/api/lists").json()
    assert [row["name"] for row in lists] == ["My Tasks", "computer"]

    created_list = client.post("/api/lists", json={"name": "Work"}, headers=headers)
    assert created_list.status_code == 201
    list_id = created_list.json()["id"]
    due = date.today() + timedelta(days=2)
    task = client.post(
        "/api/tasks",
        json={
            "list_id": list_id,
            "title": "Plan release",
            "due_date": due.isoformat(),
            "reminder_at": f"{due.isoformat()}T09:30:00+05:30",
            "duration_minutes": 45,
            "repeat": "daily",
        },
        headers=headers,
    )
    assert task.status_code == 201, task.text
    task_id = task.json()["id"]
    assert client.get(f"/api/tasks?list_id={list_id}&completed=false").json()[0]["id"] == task_id
    assert client.get(f"/api/calendar?from={due.isoformat()}&to={due.isoformat()}").json()[0]["id"] == task_id
    assert client.get(f"/api/calendar?from={(due + timedelta(days=1)).isoformat()}&to={due.isoformat()}").status_code == 422

    subtask = client.post(
        f"/api/tasks/{task_id}/subtasks", json={"title": "Draft notes"}, headers=headers
    )
    assert subtask.status_code == 201
    patched_subtask = client.patch(
        f"/api/tasks/{task_id}/subtasks/{subtask.json()['id']}",
        json={"done": True},
        headers=headers,
    )
    assert patched_subtask.json()["done"] is True

    toggled = client.post(f"/api/tasks/{task_id}/toggle", headers=headers)
    assert toggled.status_code == 200
    assert toggled.json()["due_date"] == (due + timedelta(days=1)).isoformat()
    assert toggled.json()["completed"] is False

    completed = client.patch(f"/api/tasks/{task_id}", json={"completed": True}, headers=headers)
    assert completed.status_code == 200
    deleted = client.delete("/api/tasks/completed", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] == 1

    assert client.delete(f"/api/lists/{list_id}", headers=headers).status_code == 204


def test_habit_entries_and_date_window(client: TestClient) -> None:
    register(client, "habit")
    headers = csrf_headers(client)
    habit = client.post(
        "/api/habits",
        json={"name": "Read", "type": "count", "target": 20, "unit": "pages", "schedule": "daily"},
        headers=headers,
    )
    assert habit.status_code == 201, habit.text
    habit_id = habit.json()["id"]
    today = date.today()
    entry = client.put(
        f"/api/habits/{habit_id}/entries/{today.isoformat()}",
        json={"value": 12.5},
        headers=headers,
    )
    assert entry.status_code == 200
    note = client.put(
        f"/api/habits/{habit_id}/entries/{today.isoformat()}/note",
        json={"note": "Finished a chapter"},
        headers=headers,
    )
    assert note.status_code == 200
    assert note.json()["value"] == 12.5
    assert note.json()["note"] == "Finished a chapter"

    window = client.get(f"/api/habits?from={today.isoformat()}&to={today.isoformat()}")
    assert window.status_code == 200
    assert window.json()[0]["entries"][0]["entry_date"] == today.isoformat()
    updated = client.patch(f"/api/habits/{habit_id}", json={"target": 25}, headers=headers)
    assert updated.json()["target"] == 25
    assert client.delete(f"/api/habits/{habit_id}", headers=headers).status_code == 204


def test_users_cannot_read_or_mutate_each_others_data(client: TestClient) -> None:
    alice = TestClient(client.app)
    bob = TestClient(client.app)
    register(alice, "alice")
    register(bob, "bob")
    alice_headers = csrf_headers(alice)
    bob_headers = csrf_headers(bob)

    alice_list = alice.post("/api/lists", json={"name": "Private"}, headers=alice_headers).json()
    due = date.today()
    alice_task = alice.post(
        "/api/tasks",
        json={"list_id": alice_list["id"], "title": "Private task", "due_date": due.isoformat()},
        headers=alice_headers,
    ).json()
    alice_subtask = alice.post(
        f"/api/tasks/{alice_task['id']}/subtasks", json={"title": "Private child"}, headers=alice_headers
    ).json()
    alice_habit = alice.post("/api/habits", json={"name": "Private habit"}, headers=alice_headers).json()
    alice_entry = alice.put(
        f"/api/habits/{alice_habit['id']}/entries/{due.isoformat()}",
        json={"value": 1},
        headers=alice_headers,
    ).json()

    assert all(row["id"] != alice_list["id"] for row in bob.get("/api/lists").json())
    assert all(row["id"] != alice_task["id"] for row in bob.get("/api/tasks").json())
    assert all(row["id"] != alice_task["id"] for row in bob.get(f"/api/calendar?from={due}&to={due}").json())
    assert all(row["id"] != alice_habit["id"] for row in bob.get("/api/habits").json())

    mutations = [
        bob.patch(f"/api/lists/{alice_list['id']}", json={"name": "stolen"}, headers=bob_headers),
        bob.delete(f"/api/lists/{alice_list['id']}", headers=bob_headers),
        bob.patch(f"/api/tasks/{alice_task['id']}", json={"title": "stolen"}, headers=bob_headers),
        bob.post(f"/api/tasks/{alice_task['id']}/toggle", headers=bob_headers),
        bob.delete(f"/api/tasks/{alice_task['id']}", headers=bob_headers),
        bob.patch(
            f"/api/tasks/{alice_task['id']}/subtasks/{alice_subtask['id']}",
            json={"done": True},
            headers=bob_headers,
        ),
        bob.post(f"/api/tasks/{alice_task['id']}/subtasks", json={"title": "intrude"}, headers=bob_headers),
        bob.patch(f"/api/habits/{alice_habit['id']}", json={"name": "stolen"}, headers=bob_headers),
        bob.delete(f"/api/habits/{alice_habit['id']}", headers=bob_headers),
        bob.put(
            f"/api/habits/{alice_habit['id']}/entries/{due.isoformat()}",
            json={"value": 99},
            headers=bob_headers,
        ),
        bob.put(
            f"/api/habits/{alice_habit['id']}/entries/{due.isoformat()}/note",
            json={"note": "stolen"},
            headers=bob_headers,
        ),
    ]
    assert [response.status_code for response in mutations] == [404] * len(mutations)

    assert alice.get("/api/tasks").json()[0]["title"] == "Private task"
    assert alice.get("/api/habits").json()[0]["id"] == alice_habit["id"]
    assert alice.get(f"/api/habits?from={due}&to={due}").json()[0]["entries"][0]["id"] == alice_entry["id"]


def test_state_changes_require_csrf(client: TestClient) -> None:
    register(client, "csrf")
    response = client.post("/api/lists", json={"name": "No token"})
    assert response.status_code == 403
