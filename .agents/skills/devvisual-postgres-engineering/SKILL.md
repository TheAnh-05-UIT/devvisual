---
name: devvisual-postgres-engineering
description: Design and review PostgreSQL schemas, SQLAlchemy transactions, migrations, and query performance for DevVisual.
---

# DevVisual PostgreSQL engineering

1. Define ownership, keys and constraints, nullability, indexes, and access paths with PostgreSQL and SQLAlchemy documentation for the target versions. Align model and migration changes and assess row counts, lock duration, and compatibility with deployed readers and writers.
2. Bind transactions to use cases and document retries and idempotence. Parameterize statements, constrain tenant-owned reads and writes, and verify cross-tenant denial with isolated fixtures. Keep database URLs and row data out of diagnostics.
3. Use representative cardinalities and query plans to justify indexes and pooling. Capture read-only plans in approved environments. Use isolated fixtures for plans that execute statements and for migration rehearsal.
4. Verify forward migration and application rollback compatibility with historic data. Prefer additive schema evolution and bounded backfills with observable progress. Surface destructive proposals as blockers under repository policy.
