# Session state

Updated: {{YYYY-MM-DD HH:MM, timezone}}.

The user's explicit instructions and the current state of the work, so the next session continues
without asking again. Instructions here outrank skill defaults; `AGENTS.md` outranks this file.

## Explicit user instructions

One bullet per instruction, close to the user's own words, with the date. Remove an instruction only
when the user withdraws or replaces it, and say which one replaced it.

- {{YYYY-MM-DD}}: {{instruction}}

## Current state

- **Branch and build:** {{branch, short SHA, whether `main` is green}}.
- **Stand:** {{where it runs, which version, demo data seeded or not}}.
- **P0 scenario:** {{which steps of the jury route work end to end, which do not}}.

## How to continue

{{The exact next action: file, command, issue. Enough for a fresh session to start in one minute.}}

## Pitfalls already hit

- {{Symptom}} → {{cause}} → {{what works instead}}.

## Done

- {{What was finished, with the evidence: test, run, screenshot, commit}}.

## Left, in order

1. {{Next task and why it is next: criterion weight, blocker}}.

## Red checks

- {{Check that fails now, the command that shows it, and whether it is known and accepted}}.
