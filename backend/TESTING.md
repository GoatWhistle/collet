# Backend validation

Read before changing tests or reporting a backend change as validated. The architecture contract is
in [ARCHITECTURE.md](ARCHITECTURE.md); test doubles and fixtures live only in `backend/tests/`.

Test folders mirror layer responsibilities: `domain/`, `usecase/`, `repository/`, `adapter/` and
`controller/`. Keep import-contract checks in `architecture/` and full running-stand scenarios in
`e2e/`. The default PostgreSQL repository has `repository/postgres/`; add provider-specific
`adapter/<provider>/` folders when implemented.

## Test by responsibility

| Scope | Exercise | Evidence |
| --- | --- | --- |
| Domain | Pure rules and state transitions on ordinary Python values | Valid cases, boundary values and rejection without mutation |
| Use case | Use cases through their public interface, supplying test implementations of ports | Access decisions, orchestration, expected failures and transaction behavior |
| PostgreSQL repository | Real disposable PostgreSQL with the actual migrations | Queries, constraints, rollback and concurrent operations |
| Provider adapter | Local deterministic responses or a local test server | Mapping, timeout/error handling and malformed provider responses |
| HTTP | Requests through the configured app and real use cases | Schemas, statuses, error envelope and visibility |
| End to end | The seeded running stand on the jury route | The actual user scenario across HTTP and storage |

An HTTP test with test doubles proves the HTTP mapping; it is not evidence of working persistence
or a completed end-to-end scenario. Database-dependent acceptance paths use real PostgreSQL.

## Environment and repeatability

- Automated checks never call external internet services or paid providers. Local disposable
  PostgreSQL and local test servers are permitted; they require no paid key.
- Keep unit tests runnable without databases. Give integration tests an explicit command and
  isolated database configuration; they fail clearly when the required database is unavailable.
- Keep slow benchmarks, quality experiments and paid runs behind separate manual commands. Default
  test collection does not spend credits, download models or silently skip a required integration
  suite while reporting the full scenario as verified.
- Supply fixed clocks, seeds and identifiers where behavior depends on them. Tests own their data
  and cleanup; order and parallel execution do not change the result.
- Use fakes for a use case's ports, while testing each production repository and adapter against
  its real or local protocol. Assert business outcomes instead of reproducing the implementation.

## Architecture checks

When the runtime package is introduced, add an automated check for its allowed imports:

- `domain` depends on domain code and permitted pure libraries.
- `usecase` depends on usecase/domain code, never on frameworks, repositories or adapters.
- `controller`, `repository` and `adapter` do not import each other.
- Inner modules do not import `main.py`, composition code or settings bound to the environment.
- Imports and re-exports remain acyclic. Cover annotation imports and package `__init__.py` files.

The check must inspect the package rather than a hand-maintained list of selected files. Confirm
that a forbidden dependency is detected before treating the guard as evidence.

## Checks before reporting completion

Once `pyproject.toml` declares the tools and the runtime exists, run from `backend/`:

```bash
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest
```

Configure the commands to include `src/app/`, the applicable scripts and tests. Declare the
architecture check and integration command alongside them in the implemented project and product
`docs/running.md`. Report which suites ran and what each demonstrates.

For behavior changes, validate the affected use case and applicable HTTP/database behavior. For
concurrency rules, exercise overlapping operations. For documentation-only changes, check affected
links and cleanup paths; a runtime suite does not demonstrate that the instructions are coherent.

The template has `pyproject.toml`, the inference ports and the Claude Agent SDK adapter, but no
`main.py`, HTTP API, database or architecture check. Its adapter tests replace the SDK `query`
function and make no network calls; they do not prove that a real Claude call works.
