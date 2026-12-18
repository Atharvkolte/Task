"""Normalize PostgreSQL URLs for SQLAlchemy's asyncpg driver."""

from sqlalchemy.engine import make_url


def asyncpg_connection_options(database_url: str) -> tuple[str, dict[str, str]]:
    """Return an asyncpg-compatible URL and TLS options.

    Neon connection strings include libpq-only parameters such as ``sslmode``
    and ``channel_binding``. SQLAlchemy's asyncpg dialect forwards unknown URL
    parameters directly to asyncpg, so translate TLS to its ``ssl`` argument.
    """
    url = make_url(database_url)
    if url.drivername == "postgresql":
        url = url.set(drivername="postgresql+asyncpg")
    query = dict(url.query)
    sslmode = query.pop("sslmode", None)
    query.pop("channel_binding", None)
    ssl = query.pop("ssl", None)
    if sslmode and ssl is None:
        ssl = "require" if sslmode in {"require", "verify-ca", "verify-full"} else sslmode
    options: dict[str, str] = {"ssl": ssl} if ssl else {}
    return url.set(query=query).render_as_string(hide_password=False), options
