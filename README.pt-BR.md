# My Planner

[Read in English](README.md)

Planner pessoal na web para organizar tarefas por dia e por semana, fazer pomodoros ligados a elas e comparar o tempo estimado com o tempo gasto.

É também um projeto de aprendizado: cada tecnologia foi escolhida para praticar o que as vagas full stack com front mais forte pedem. O produto é para uso real, pela autora e por poucas pessoas convidadas.

## Situação

A fase 1 (fundação) está em andamento. Por enquanto o repositório tem um monorepo pnpm com o front em Next.js e a API em NestJS, ligada a um PostgreSQL, conferidos pelo CI em todo pull request. A página `/status` mostra se a API e o banco estão no ar. Nenhuma função do planner existe ainda.

## Stack

| Parte | Escolha |
|---|---|
| Front | React, TypeScript e Next.js (App Router), só interface |
| API | NestJS sobre Node.js, REST |
| Banco | PostgreSQL 18 com Prisma 7, em Docker |
| Testes | Vitest, Testing Library, MSW e Testcontainers |
| Monorepo | workspaces do pnpm: `apps/web` e `apps/api` |
| Qualidade | TypeScript estrito, ESLint e Prettier |
| CI | GitHub Actions |

O contrato da API, o Storybook e os Dockerfiles dos apps chegam nos próximos tickets da fase 1.

## Como rodar

Pré-requisitos: o [pnpm](https://pnpm.io/installation) e o [Docker](https://docs.docker.com/get-started/get-docker/). O repositório fixa o pnpm 12.26.0 e o Node.js 26.14.0 no `package.json`, e o pnpm baixa os dois quando precisa.

```sh
cp .env.example .env   # e troque a senha do banco
pnpm install
pnpm db:up
pnpm dev
```

O `.env` fica fora do Git. Se a porta 5432 já estiver em uso, troque `POSTGRES_PORT` e a porta do `DATABASE_URL` no `.env`.

O `pnpm dev` sobe os dois apps:

- front: http://localhost:3000
- API: http://localhost:3001
- status da API e do banco: http://localhost:3000/status

## Comandos

Todos rodam na raiz do repositório.

| Comando | O que faz |
|---|---|
| `pnpm install` | Instala as dependências de todos os apps |
| `pnpm db:up` | Sobe o PostgreSQL de desenvolvimento e espera ele aceitar conexões |
| `pnpm db:down` | Para o PostgreSQL, mantendo os dados |
| `pnpm dev` | Sobe o front e a API em modo de desenvolvimento |
| `pnpm lint` | Roda o ESLint no monorepo inteiro |
| `pnpm format` | Formata o código com o Prettier |
| `pnpm format:check` | Confere a formatação sem mudar arquivos |
| `pnpm typecheck` | Confere os tipos de todos os apps |
| `pnpm test` | Roda os testes de todos os apps. Os da API sobem um PostgreSQL próprio no Docker |
| `pnpm build` | Gera o build de todos os apps |

## Documentação

- [Documento inicial](docs/projeto.md): objetivo, escopo, regras e fases
- [Glossário](GLOSSARY.md): as palavras usadas nas specs, nas telas e no código
- [Spec da fase 1](docs/specs/0001-fundacao.md) e [todas as specs](docs/specs/): o comportamento de cada fase
- [Decisões de arquitetura](docs/adr/)
