# My Planner

Projeto de aprendizado: a autora quer desenvolver skills, e o produto é o meio. Responda em português. Código, identificadores e commits em inglês, com os nomes do `GLOSSARY.md`.

## Briefing antes do código

Consulte os níveis em `stacks-para-novo-projeto.md` antes de cada ticket. Esse arquivo é local e fica fora do Git: se faltar nesta cópia (worktree, nuvem), trate toda tecnologia do ticket como **gap**. Os níveis não aparecem em nada versionado, inclusive briefings, Issues e PRs. Se o ticket usa algo em **gap** ou **básico**, ou desenha tela no Figma:

1. Escreva o **briefing** em `docs/briefings/<número da issue>-<slug>.md`: o que será feito e por quê, conceitos, alternativas descartadas, passo a passo, como conferir e links para a documentação oficial consultada. Tecnologia que já teve briefing recebe só o que é novo.
2. Apresente o briefing e pergunte quem implementa, a autora ou o agente. O turno termina aqui.
3. Registre a resposta no briefing. Só então começa a implementação, por quem foi escolhido.

Isso vale também dentro do `/implement`. Tickets só com tecnologia em nível **forte** ou **intermediário** vão direto para o código.

Quando a autora implementa, o agente orienta e revisa, e o código é escrito por ela.

## Fluxo

Spec → tickets → briefing → `/tdd` → `/code-review` → PR. A spec vem antes do código.

- A spec é só o arquivo `docs/specs/<NNNN>-<slug>.md`, citando os códigos de regra (T1, P1, C1) de `docs/projeto.md`. No `/to-spec`, gravar esse arquivo substitui a publicação no tracker. Os tickets são Issues do GitHub e apontam para o arquivo da spec.
- PR que muda comportamento atualiza a spec no mesmo PR.
- Um ticket por vez, cada um com seu branch e seu PR. O agente implementa com `/implement`. O merge é da autora.
- Tela só é programada depois de aprovada no Figma. Quando a spec cria ou muda uma tela, um ticket de Figma bloqueia os tickets que a programam.

## Onde olhar

- `docs/projeto.md`: antes de propor escopo, tecnologia ou ordem de trabalho. Traz o critério de desempate, as fases e as decisões em aberto.
- `GLOSSARY.md`: antes de nomear qualquer coisa em spec, tela, ticket ou código.
- `docs/adr/`: antes de mexer em contas, divisão entre front e API, pomodoro, histórico ou login.

## Limites

- Regras do planner e acesso ao banco ficam em `apps/api`. O `apps/web` é só interface.
- Prisma fica em 7.10.1. A instalação sem versão pode trazer uma candidata (rc).
- Custo zero: confirme com a autora antes de qualquer serviço pago ou cadastro.

## Agent skills

### Issue tracker

Issues do GitHub em `AnaLuizaCunha/my-planner`, via `gh`. Specs ficam em `docs/specs/`, não no tracker. Veja `docs/agents/issue-tracker.md`.

### Triage labels

Os cinco labels padrão (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). Veja `docs/agents/triage-labels.md`.

### Domain docs

Contexto único: `GLOSSARY.md` e `docs/adr/` na raiz. Veja `docs/agents/domain.md`.
