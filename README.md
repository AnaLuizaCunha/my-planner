# My Planner

[Leia em português](README.pt-BR.md)

A personal web planner to organize tasks by day and by week, run pomodoros tied to those tasks, and compare estimated time with time spent.

It is also a learning project: each technology was chosen to practice skills for full stack roles with a stronger front end. The product is meant for real use too, by the author and a few invited people.

## Status

Phase 1 (foundation) is in progress. Right now the repository has a pnpm monorepo with a Next.js front end and a NestJS API backed by PostgreSQL, checked by CI on every pull request. The `/status` page shows whether the API and the database are up. No planner feature exists yet.

## Stack

| Part | Choice |
|---|---|
| Front end | React, TypeScript and Next.js (App Router), UI only |
| API | NestJS on Node.js, REST |
| Database | PostgreSQL 18 with Prisma 7, in Docker |
| Tests | Vitest, Testing Library, MSW and Testcontainers |
| Monorepo | pnpm workspaces: `apps/web` and `apps/api` |
| Quality | TypeScript in strict mode, ESLint and Prettier |
| CI | GitHub Actions |

The API contract, Storybook and the app Dockerfiles arrive in the next tickets of phase 1.

## Getting started

Prerequisites: [pnpm](https://pnpm.io/installation) and [Docker](https://docs.docker.com/get-started/get-docker/). The repository pins pnpm 12.26.0 and Node.js 26.14.0 in `package.json`, and pnpm downloads both when needed.

```sh
cp .env.example .env   # then change the database password
pnpm install
pnpm db:up
pnpm dev
```

`.env` stays out of Git. If port 5432 is taken, change `POSTGRES_PORT` and the port in `DATABASE_URL` in `.env`.

`pnpm dev` starts both apps:

- front end: http://localhost:3000
- API: http://localhost:3001
- API and database status: http://localhost:3000/status

## Commands

All of them run from the repository root.

| Command | What it does |
|---|---|
| `pnpm install` | Installs the dependencies of every app |
| `pnpm db:up` | Starts the development PostgreSQL and waits until it accepts connections |
| `pnpm db:down` | Stops PostgreSQL, keeping its data |
| `pnpm dev` | Starts the front end and the API in development mode |
| `pnpm lint` | Runs ESLint on the whole monorepo |
| `pnpm format` | Formats the code with Prettier |
| `pnpm format:check` | Checks the formatting without changing files |
| `pnpm typecheck` | Checks the types of every app |
| `pnpm test` | Runs the tests of every app. The API tests start their own PostgreSQL in Docker |
| `pnpm build` | Builds every app |

## Documentation

The project documents are written in Portuguese.

- [Project overview](docs/projeto.md): goals, scope, rules and phases
- [Glossary](GLOSSARY.md): the words used in specs, screens and code
- [Phase 1 spec](docs/specs/0001-fundacao.md) and [all specs](docs/specs/): the behavior of each phase
- [Architecture decisions](docs/adr/)
