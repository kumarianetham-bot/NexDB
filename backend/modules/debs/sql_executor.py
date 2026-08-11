"""
SQL execution utilities for isolated Deb sandboxes.

This module is intentionally narrow in scope: it supports running raw SQL
inside a per-Deb PostgreSQL schema using a localized search_path.

NOTE: The SQL statement splitter is a simplification that breaks on semicolons
inside string literals and quoted identifiers. It is acceptable for MVP but not
bulletproof.
"""

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

FORBIDDEN_SQL_PATTERNS = [
    "SET SEARCH_PATH",
    "DROP SCHEMA",
    "DROP DATABASE",
    "CREATE SCHEMA",
    "ALTER SYSTEM",
    "PG_CATALOG",
]


def _schema_name(deb_id: int) -> str:
    return f"deb_{deb_id}"


async def ensure_sandbox_schema(session: AsyncSession, deb_id: int) -> None:
    schema_name = _schema_name(deb_id)
    await session.execute(text(f"CREATE SCHEMA IF NOT EXISTS {schema_name}"))
    await session.commit()


async def execute_sql(session: AsyncSession, deb_id: int, sql: str) -> dict:
    schema_name = _schema_name(deb_id)
    statements = [statement.strip() for statement in sql.split(";") if statement.strip()]
    if not statements:
        raise ValueError("No SQL statements provided.")

    for statement in statements:
        upper_statement = statement.upper()
        for forbidden in FORBIDDEN_SQL_PATTERNS:
            if forbidden in upper_statement:
                raise ValueError(f"Forbidden SQL pattern detected: {forbidden}")

    try:
        await session.execute(text(f"SET search_path TO {schema_name}"))

        last_result = None
        for statement in statements:
            last_result = await session.execute(text(statement))

        if last_result is not None and last_result.returns_rows:
            rows = last_result.fetchall()
            await session.commit()
            return {
                "columns": list(last_result.keys()),
                "rows": [dict(row._mapping) for row in rows],
                "row_count": len(rows),
                "message": None,
            }

        await session.commit()
        return {
            "columns": [],
            "rows": [],
            "row_count": last_result.rowcount if last_result is not None else 0,
            "message": f"{len(statements)} statement(s) executed successfully.",
        }
    except Exception:
        await session.rollback()
        raise
