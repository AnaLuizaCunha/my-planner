# My Planner

[Read in English](README.md)

Planner pessoal na web para organizar tarefas por dia e por semana, fazer pomodoros ligados a elas e comparar o tempo estimado com o tempo gasto.

É também um projeto de aprendizado: cada tecnologia foi escolhida para praticar o que as vagas full stack com front mais forte pedem. O produto é para uso real, pela autora e por poucas pessoas convidadas.

## Situação

A fase 1 (fundação) está em andamento. Por enquanto o repositório tem um monorepo pnpm com o front em Next.js e a API em NestJS, conferidos pelo CI em todo pull request. Nenhuma função do planner existe ainda.

## Stack

| Parte | Escolha |
|---|---|
| Front | React, TypeScript e Next.js (App Router), só interface |
| API | NestJS sobre Node.js, REST |
| Monorepo | workspaces do pnpm: `apps/web` e `apps/api` |
| Qualidade | TypeScript estrito, ESLint e Prettier |
| CI | GitHub Actions |

Banco, contrato da API, testes e Docker chegam nos próximos tickets da fase 1.

## Como rodar

O único pré-requisito é o [pnpm](https://pnpm.io/installation). O repositório fixa o pnpm 12.26.0 e o Node.js 26.14.0 no `package.json`, e o pnpm baixa os dois quando precisa.

```sh
pnpm install
pnpm dev
```

O `pnpm dev` sobe os dois apps:

- front: http://localhost:3000
- API: http://localhost:3001

## Comandos

Todos rodam na raiz do repositório.

| Comando | O que faz |
|---|---|
| `pnpm install` | Instala as dependências de todos os apps |
| `pnpm dev` | Sobe o front e a API em modo de desenvolvimento |
| `pnpm lint` | Roda o ESLint no monorepo inteiro |
| `pnpm format` | Formata o código com o Prettier |
| `pnpm format:check` | Confere a formatação sem mudar arquivos |
| `pnpm typecheck` | Confere os tipos de todos os apps |
| `pnpm test` | Roda os testes de todos os apps |
| `pnpm build` | Gera o build de todos os apps |

## Documentação

- [Documento inicial](docs/projeto.md): objetivo, escopo, regras e fases
- [Glossário](GLOSSARY.md): as palavras usadas nas specs, nas telas e no código
- [Spec da fase 1](docs/specs/0001-fundacao.md) e [todas as specs](docs/specs/): o comportamento de cada fase
- [Decisões de arquitetura](docs/adr/)
