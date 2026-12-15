from __future__ import annotations

import os
from collections.abc import Generator
from urllib.parse import urlparse

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.pool import NullPool
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine


TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL")
if TEST_DATABASE_URL:
    parsed_url = urlparse(TEST_DATABASE_URL)
    if parsed_url.hostname not in {"localhost", "127.0.0.1", "::1"}:
        raise RuntimeError("TEST_DATABASE_URL must point to a local test database")
    if not parsed_url.path.rstrip("/").endswith("_test"):
        raise RuntimeError("TEST_DATABASE_URL database name must end in _test")
    # Alembic reads DATABASE_URL through the application settings.
    os.environ["DATABASE_URL"] = TEST_DATABASE_URL


@pytest.fixture(scope="session", autouse=True)
def migrate_test_database() -> Generator[None, None, None]:
    if not TEST_DATABASE_URL:
        pytest.skip("Set TEST_DATABASE_URL to a dedicated local database ending in _test")
    command.upgrade(Config("alembic.ini"), "head")
    yield


@pytest.fixture(scope="session")
def client(migrate_test_database: None) -> Generator[TestClient, None, None]:
    from backend.core.deps import get_db
    from backend.main import app

    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        import asyncio

        asyncio.run(engine.dispose())
