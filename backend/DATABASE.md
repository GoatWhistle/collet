# Backend persistence

Read before changing storage, migrations, transactions or seed data. PostgreSQL 16 and Alembic are
the default; layer ownership follows [ARCHITECTURE.md](ARCHITECTURE.md).

## Persistence adapter

- Put database connection/session factories, queries, ORM models and row mappings in
  `src/app/adapter/postgres/`. If an ORM is used, its types remain inside this adapter.
- Implement application ports with methods matching the scenarios' actual query and write needs.
  Inputs and outputs are ordinary application/domain types, including pagination results.
- Parameterize values in queries. Allow dynamic identifiers or ordering only from an explicit
  allowlist; user input never becomes executable SQL.
- Keep pools shared by lifecycle, and transactions/sessions scoped to one operation. Close or
  release resources on success, failure and cancellation.
- Choose sync or async database access explicitly and match the driver, request execution and
  lifecycle to that choice. Blocking I/O does not run directly on an async event loop.

## Transactions and concurrency

- The application use case defines which changes are atomic. A transaction port supplies the
  repositories for that scope; the PostgreSQL adapter performs commit/rollback.
- An exception or rejected operation rolls back its changes. Repositories do not independently
  commit steps of a use case that must succeed together.
- State checks followed by writes must remain valid under concurrent requests. Use constraints,
  conditional updates, version checks or appropriate locks; a prior unlocked read alone is not a
  concurrency guarantee.
- Constraints protect uniqueness, references and supported value bounds. Translate known constraint
  violations into defined application failures; do not swallow unrelated database errors.
- Keep external network calls outside transactions that hold database locks. If a scenario needs
  both persistence and an external effect, define its retry/idempotency behavior and failure state
  before implementation. Record the chosen mechanism in an ADR when warranted.
- Retried actions and seed operations do not duplicate effects. Introduce an idempotency key when
  the scenario requires a durable retry guarantee, rather than applying one to every endpoint.

## Migrations

- Store Alembic revisions under `backend/migrations/`. Every persistent schema change has a revision
  and a reviewed data migration when existing records need conversion.
- Run migrations once, before the backend starts, through a dedicated Compose service. Request
  handlers and application workers do not create tables on startup.
- Treat shared or deployed revisions as immutable. Add a new revision for a correction; use a fresh
  disposable database when validating a rewritten local migration chain.
- Assess defaults, nullability, uniqueness, indexes and existing data together. Define rollback or
  restore behavior for destructive changes and document any irreversible step.
- Integration checks use the actual migration chain rather than ORM metadata table creation.

## Seed data

- Provide one documented command that seeds synthetic demo data into the real database. Seed scripts
  call application use cases, preserving business rules and permissions.
- Keep fixtures for unit tests in `tests/`. Demo source records may live in an explicitly named data
  file read by the seed command; they are never returned as canned API responses.
- Use stable seed identifiers and explicit inputs so repeating the command does not duplicate
  records. Identify demo data as synthetic in the product's documentation.
- Seeding is an explicit development/demo operation. It does not silently create production users
  or populate a production database during application startup.

## Product documentation

Document connection settings and seed/migration commands in `docs/running.md`, persistence ownership
in `docs/architecture.md`, and durable decisions in `docs/adr/`. Those files describe the implemented
project and remain available after these internal instructions are removed.
