import asyncio

from core.database import async_session_factory
from shared.ai.client import get_ai_client
from shared.rag.repository import RagKnowledgeRepository


KNOWLEDGE_CHUNKS: list[tuple[str, str]] = [
    (
        "normalization",
        "First normal form (1NF) means every column stores atomic values and each row is uniquely identifiable. For example, store one phone number per row in a customer_phones table instead of putting 'home, work, mobile' in a single customers.phone_numbers field.",
    ),
    (
        "normalization",
        "Second normal form (2NF) applies to tables with composite keys: every non-key column must depend on the whole key, not just part of it. In an order_items table keyed by order_id and product_id, product_name belongs in products because it depends only on product_id.",
    ),
    (
        "normalization",
        "Third normal form (3NF) removes transitive dependencies: non-key columns should not describe other non-key columns. If employees has department_id and department_name, department_name should move to departments so updates do not create inconsistent department labels.",
    ),
    (
        "normalization",
        "Normalize when facts change independently and duplication would create update anomalies. A shipping address snapshot on an order is often intentionally copied, but the customer's current profile address should live in one customer_addresses structure.",
    ),
    (
        "indexing",
        "Create indexes for columns used frequently in WHERE filters, JOIN predicates, and ORDER BY clauses, but avoid indexing every column. Each extra index slows INSERT, UPDATE, and DELETE because PostgreSQL must maintain the index alongside the table.",
    ),
    (
        "indexing",
        "Composite indexes are most useful when their leading columns match common query filters. An index on (tenant_id, created_at) helps WHERE tenant_id = ? ORDER BY created_at, but it is usually not helpful for filtering only by created_at.",
    ),
    (
        "indexing",
        "Use partial indexes when a query repeatedly targets a small subset of rows. For example, CREATE INDEX ON tasks (due_at) WHERE status = 'open' keeps the index smaller and faster than indexing every completed task too.",
    ),
    (
        "indexing",
        "Use expression indexes when queries filter on a computed expression such as lower(email). Without an index on lower(email), PostgreSQL usually cannot use a plain email index for case-insensitive lookup.",
    ),
    (
        "security",
        "Prevent SQL injection by sending user values as parameters, never by concatenating raw strings into SQL. Table names and column names cannot be bound as ordinary parameters, so validate them against an allowlist before including them in generated SQL.",
    ),
    (
        "security",
        "For dynamic search screens, build SQL from trusted fragments and bind only values. A safe pattern is to map accepted filter names to known column expressions, then pass the user's actual search text through query parameters.",
    ),
    (
        "joins",
        "Use JOINs when the result needs columns from multiple related tables or when the relationship itself is part of the answer. For example, listing orders with customer email is naturally expressed as orders JOIN customers ON customers.id = orders.customer_id.",
    ),
    (
        "joins",
        "Use EXISTS subqueries when you only need to test whether related rows exist. For example, finding customers who have at least one unpaid invoice can be clearer and faster with WHERE EXISTS than joining and deduplicating customers.",
    ),
    (
        "postgresql",
        "PostgreSQL folds unquoted identifiers to lowercase, so created_at and Created_At refer to the same unquoted name but \"Created_At\" is case-sensitive forever. Prefer lowercase snake_case identifiers to avoid quoting surprises in tools and migrations.",
    ),
    (
        "postgresql",
        "NULL is not equal to anything, including another NULL. Use IS NULL, IS NOT NULL, or IS NOT DISTINCT FROM when comparisons must treat two NULL values as matching.",
    ),
    (
        "postgresql",
        "Avoid SELECT * in application queries because schema changes can silently alter payload size and column order assumptions. Name the columns you need so indexes, API responses, and reviews stay easier to reason about.",
    ),
    (
        "foreign_keys",
        "Foreign keys should reference stable primary or unique keys and should have indexes on the referencing columns for efficient joins and deletes. PostgreSQL does not automatically index the child-side foreign key column.",
    ),
    (
        "foreign_keys",
        "Choose ON DELETE behavior deliberately. CASCADE is useful for owned child rows like order_items, while RESTRICT or NO ACTION is safer for shared reference data such as currencies or product categories.",
    ),
    (
        "denormalization",
        "Denormalize when read performance or historical accuracy justifies duplicating data, and document which field is the source of truth. Common examples include cached counters, search documents, and order-time snapshots of names or prices.",
    ),
]


async def seed() -> None:
    ai_client = get_ai_client()
    async with async_session_factory() as session:
        repository = RagKnowledgeRepository(session)
        if await repository.has_chunks():
            print("knowledge_chunks already contains rows; skipping seed.")
            return

        total = len(KNOWLEDGE_CHUNKS)
        for index, (category, content) in enumerate(KNOWLEDGE_CHUNKS, start=1):
            print(f"[{index}/{total}] Embedding {category}: {content[:72]}...")
            embedding = await ai_client.embed(content)
            await repository.add_chunk(category=category, content=content, embedding=embedding)

    print(f"Seeded {len(KNOWLEDGE_CHUNKS)} knowledge chunks.")


if __name__ == "__main__":
    asyncio.run(seed())
