# Backend architecture

Read before implementing or restructuring backend code. Follow Clean Architecture: business rules
and use cases own their interfaces; outer modules implement transport and external dependencies.

## Layout

Paths below are relative to `backend/`. The scaffold uses `app` as its default package name. Use it
consistently in the future manifest, imports, startup command and tests; rename it together if the
project chooses another name. Create subject modules as the real scenario requires them.

```text
backend/
  AGENTS.md
  ARCHITECTURE.md
  API.md
  DATABASE.md
  TESTING.md
  src/app/
    domain/
    application/
    adapter/
      postgres/
    controller/
  migrations/
    versions/
  tests/
    domain/
    application/
    adapter/
      postgres/
    controller/
    architecture/
    e2e/
  scripts/
  benchmarks/
```

Each empty leaf folder contains `.gitkeep` so Git can preserve the layout. Remove that file when
adding actual content. During bootstrap, add `pyproject.toml`, `uv.lock`, `Dockerfile`, `alembic.ini`,
package modules and `src/app/main.py`; the folder scaffold alone is not a runnable backend.

The Markdown instructions are internal and scrubbed before submission. Runtime source, migrations,
tests and project configuration ship. Benchmarks and scripts call the same application logic as the
product. Reference material stays outside the runtime package and is read only by its explicit owner.

## Responsibilities and imports

| Module | Owns | Allowed project dependencies |
| --- | --- | --- |
| `domain` | Entities, value objects, business invariants, state transitions, pure calculations, domain errors | `domain` |
| `application` | Use cases, commands/results, authorization decisions, ports, transaction scope | `application`, `domain` |
| `adapter` | Database access, ORM models, external clients, provider implementations, file/queue access | `adapter`, `application`, `domain` |
| `controller` | HTTP routes, Pydantic schemas, request/result mapping, authentication extraction, HTTP error mapping | `controller`, `application`, `domain` |
| `main.py` | Configuration, concrete dependency construction, lifecycle, router registration | All runtime modules |

`domain` and `application` use ordinary Python types. They do not import FastAPI, Pydantic,
SQLAlchemy, database drivers, provider SDKs, `adapter`, `controller` or `main.py`. Pure computation
libraries require an explicit project decision when standard Python is insufficient. Dependencies
stay acyclic, including imports used only for annotations or hidden inside functions.

Controllers do not import adapters. Adapters do not import controllers. The composition root is the
place that knows both. Internal calculations stay inside their owning module; an interface is needed
where a use case depends on an external capability.

## Domain

- Express business invariants next to the entity or value they protect, using domain language from
  `docs/glossary.md`. Reuse the same rule for HTTP, seed scripts, workers and command-line entry points.
- Reject invalid transitions before mutating state. Domain errors describe the business failure,
  without HTTP statuses or localized text.
- Use a pure domain function for a rule spanning several entities. Give its file the subject's name.
- Time, randomness and identifiers affecting business behavior arrive as values or supplied
  dependencies; pure rules do not reach for environment variables, global clocks or network clients.

## Application

- A use case represents a user or system action with a small typed input and result. It loads the
  required state, checks the actor's access, invokes domain rules and coordinates persistence.
- Declare ports next to the scenarios that use them, using typed protocols or abstract interfaces.
  Name methods after required operations; expose domain values or application results.
- Keep database sessions, ORM rows, HTTP requests/responses and provider objects outside port
  signatures. Commands/results may be dataclasses; they carry no framework validation behavior.
- Supply repositories, transaction scopes, providers and clocks through constructors. Construction
  does not select implementations or perform I/O.
- The use case owns the consistency boundary. Database commits and rollbacks are performed through
  its transaction port; controllers and domain entities do not commit.

## Adapters and controllers

- Map ORM rows to domain values inside the database adapter. Map external provider responses inside
  that provider's adapter. Translate provider-specific failures into failures defined by the port.
- Repositories implement persistence/query operations. Decisions about allowed business actions
  remain in the domain and application; database constraints support those rules under concurrency.
- HTTP schemas live in `controller/`. Validate request shape there, invoke the use case and map its
  result to an explicit response schema. HTTP mapping is specified in [API.md](API.md).
- Keep parsing and persistence models separate even when they initially share fields. Public input
  must not become an ORM object or select arbitrary stored attributes.

## Composition and lifecycle

- `main.py` is the composition root: read configuration, choose implementations, build use cases
  and register their routers. Use ordinary factories and constructors for wiring.
- Database pools and provider clients are started and closed through the application lifecycle.
  Transaction/session resources have request or operation scope, not shared mutable global state.
- A worker or script may have its own entry point and reuse common composition functions. It calls
  the same application interfaces; it does not depend on HTTP controllers.
- Add a separate composition module when wiring outgrows `main.py`. Domain and application modules
  never import the composition root, including through re-exports in `__init__.py`.

## Where new code belongs

| Change | Location |
| --- | --- |
| New invariant or state transition | `domain/<subject>/` |
| New action or access decision | `application/<subject>/` |
| Port required by an action | Its owning `application/<subject>/` module |
| PostgreSQL query or ORM mapping | `adapter/postgres/` |
| External provider implementation | `adapter/<provider>/` |
| HTTP endpoint or schema | `controller/<subject>/` |
| Schema change | `migrations/` |
| Concrete dependency selection | `main.py` or composition module |

Use subject names within each layer. A new generic `models/` or `service/` bucket obscures whether
code owns domain rules, transport, persistence or orchestration; place it by that responsibility.
Enforce the import contract as described in [TESTING.md](TESTING.md).
