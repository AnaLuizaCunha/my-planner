# My Planner: documento inicial

Resultado da entrevista de 30/11/2026. Ele diz o que o projeto é, o que entra na v1 e como o trabalho acontece. As palavras seguem o [glossário](../GLOSSARY.md), as decisões difíceis de reverter estão em [adr/](adr/), e o comportamento detalhado de cada parte fica nas specs.

## O projeto

Planner pessoal na web para organizar tarefas por dia e por semana, fazer pomodoros ligados a elas e comparar o tempo estimado com o tempo gasto.

O objetivo é desenvolver skills mirando vagas **full stack com front mais forte**. O produto também é para uso real: a v1 substitui o que a autora usa hoje. As tecnologias foram escolhidas a partir de um levantamento de vagas, que fica só na máquina da autora.

- **Quem usa**: a autora e poucas pessoas convidadas por ela, 2 ou 3 contas no total, todas criadas por ela. Construído para várias contas com os mesmos recursos ([ADR 0001](adr/0001-varias-contas-desde-o-inicio.md)).
- **Onde**: web responsiva, pensada primeiro para o computador e utilizável no celular para consultar e marcar tarefas.
- **Ritmo**: 2 horas por dia em média, sem prazo.
- **Custo**: zero por enquanto, com tudo em Docker. AWS é uma fase futura.
- **Vitrine**: repositório público. Código e commits em inglês; interface, specs, glossário, ADRs e Storybook em português; README nos dois idiomas.
- **Nome**: `my-planner` e "My Planner" são provisórios.

## Como decidir

1. **Aprender vence a simplicidade** quando a tecnologia está na prioridade 1 ou 2 do levantamento e resolve algo que o planner precisa. Fora disso, vence o mais simples.
2. **O design system cresce sob demanda.** Só entra o que as telas da v1 usam.
3. **Nada muda de lugar sozinho.** O planner mostra o que atrasou, e a pessoa decide.
4. **Histórico não se perde**, mesmo quando a v1 não o mostra ([ADR 0004](adr/0004-historico-preservado.md)).

## Escopo da v1

**Entra:** login com nome de usuário e senha, conta de demonstração, lista diária, lista semanal, tarefas atrasadas, pomodoro, estimativa, registro manual e comparação entre estimado e gasto.

**Não entra:** cadastro, recuperação e troca de senha pelo planner, login com Google, lista mensal, compromissos com hora, categorias, prioridades, subtarefas, repetição, hábitos, registros de aprendizado, livros, chat, finanças, módulos que cada conta liga ou desliga, aplicativo nativo.

## Regras do planner

Os códigos servem para as specs, os tickets e os testes apontarem para a regra.

### Tarefas

| Código | Regra |
|---|---|
| T1 | Toda tarefa pertence a uma semana e pode ou não ter um dia planejado dentro dela. |
| T2 | Título e semana são obrigatórios. Observação, dia planejado e estimativa em minutos são opcionais. A ordem na lista é manual, arrastando ou com os botões "mover para cima" e "mover para baixo". |
| T3 | A tela da semana mostra os 7 dias e a coluna "Sem dia". Ao ganhar um dia, a tarefa muda de lugar, sem duplicar. |
| T4 | A tela do dia mostra as tarefas daquele dia. A do dia atual também mostra a seção "Atrasadas". |
| T5 | Tarefa não feita fica no dia planejado e aparece em "Atrasadas". De lá, a pessoa move para um dia da semana atual, de hoje em diante, devolve para "Sem dia" da semana atual, conclui ou exclui. |
| T6 | O que sobra sem dia em uma semana que já passou também aparece em "Atrasadas". |
| T7 | Todo adiamento é registrado, de onde para onde. |
| T8 | Concluir uma tarefa atrasada sem movê-la a mantém no dia planejado, com o dia real da conclusão. |
| T9 | Excluir pede confirmação. A tarefa excluída sai das listas, não pode ser restaurada na v1, e o tempo gasto nela continua no total do dia. |
| T10 | A estimativa pode mudar até a conclusão. Reabrir a tarefa destrava. |
| T11 | A semana vai de segunda a domingo, no fuso horário da conta. Na v1, toda conta usa o fuso de São Paulo, e a escolha do fuso chega com o cadastro. |

### Pomodoro e tempo

| Código | Regra |
|---|---|
| P1 | Só um pomodoro em andamento por conta, contando o pausado. |
| P2 | Durações fixas na v1: 25 min de foco, 5 de descanso curto e 15 de descanso longo a cada 4 pomodoros completos. |
| P3 | O pomodoro é feito de trechos, cada um com uma tarefa ou avulso ([ADR 0003](adr/0003-pomodoro-em-trechos-com-relogio-na-api.md)). |
| P4 | Tarefa sem dia também pode receber pomodoro. |
| P5 | Dá para pausar. O tempo pausado não conta, e após 2 horas o pomodoro é encerrado com o tempo já feito. |
| P6 | Encerrar antes do fim registra o tempo feito, mas não conta para o descanso longo. |
| P7 | Ao concluir a tarefa no meio do pomodoro, a pessoa escolhe: encerrar, continuar em outra tarefa ou continuar avulso. |
| P8 | Fechar a aba não perde o pomodoro. Se o fim já passou, ele conta como completo, com a duração definida e nunca mais que ela. |
| P9 | Um pomodoro esquecido ligado pode ter o registro excluído. |
| P10 | Com a aba aberta, o fim toca um som e mostra uma notificação. O descanso começa com um clique. |
| P11 | O pomodoro pertence ao dia em que começou. |
| P12 | Um trecho avulso pode ser ligado a uma tarefa depois. Até lá, entra no total do dia, mas não na comparação com estimativas. |
| P13 | Dá para registrar minutos à mão em uma tarefa e um dia. O registro aparece como manual. |

### Contas

| Código | Regra |
|---|---|
| C1 | Uma conta nunca vê dados de outra. |
| C2 | O login é por nome de usuário e senha, com sessão em cookie seguro ([ADR 0006](adr/0006-login-com-nome-de-usuario-e-senha.md)). |
| C3 | "Ver demonstração" cria uma conta temporária com dados de exemplo. O acesso termina em 24 horas, e os dados são apagados na limpeza seguinte, que roda ao criar uma nova demonstração e ao ligar a API. |
| C4 | Não há cadastro. A autora cria as contas e troca senhas por um comando, e trocar a senha encerra todas as sessões da conta. |
| C5 | Sair encerra só a sessão do aparelho em uso. |
| C6 | A partir do primeiro deploy, o login limita as tentativas erradas por IP e nome de usuário. |
| C7 | A partir do primeiro deploy, "Ver demonstração" tem limite por IP e um teto de demonstrações ativas. No teto, a pessoa recebe "tente mais tarde". |

## Design

- **Clima**: calmo, com cara de papel e caderno, poucos elementos por tela, **uma cor de destaque**, temas claro e escuro desde os tokens.
- **Inspiração**: o app Tiimo, só no clima. Paleta, ícones e mascote são próprios, e as tarefas não têm emoji nem cor.
- **Figma**: identidade, tokens, componentes e telas da v1 são desenhados lá, com o Claude. Cada tela tem briefing, escolha de quem desenha e aprovação da autora. Nenhuma tela é programada antes disso.
- **Como o Claude desenha**: pelo conector oficial do Figma, que [só escreve em planos pagos ou Education](https://developers.figma.com/docs/figma-mcp-server/write-to-canvas/). O Figma Education da autora já foi aceito.
- **Exceção**: a página técnica `/status` da fase 1 mostra o estado da API e do banco. Ela nasce genérica, sem Figma, continua no projeto como página interna e passa a usar os tokens e componentes do design system quando eles existirem.
- **Telas mudadas por spec**: todas as telas da v1 são desenhadas na fase 2. Se a spec de uma fase posterior mudar uma regra que afeta uma tela aprovada, a tela volta ao Figma antes do código.
- **Storybook**: cada componente tem story, estados, teste e checagem de acessibilidade antes de ir para uma tela. As telas também ficam lá, como componentes que só recebem dados por props, com os estados vazio, carregando, com dados e erro. A busca de dados fica numa camada separada, fora do Storybook.

## Stack

| Parte | Escolha |
|---|---|
| Front | React, TypeScript e Next.js, só interface ([ADR 0002](adr/0002-api-separada-em-nestjs-com-front-em-nextjs.md)) |
| Dados no front | TanStack Query no navegador, com repasse de rotas do Next.js até a API ([ADR 0007](adr/0007-dados-buscados-no-navegador-com-tanstack-query.md)) |
| API | NestJS sobre Node.js, REST |
| Contrato | OpenAPI publicado pela API, com os tipos do front gerados dele |
| Banco | PostgreSQL |
| ORM | Prisma fixado em 7.10.1 |
| Estilos | Tailwind 4 com tokens próprios, e Radix só onde a acessibilidade é difícil |
| Componentes | Storybook |
| Testes | Vitest, Testing Library, API com PostgreSQL real em Docker, Playwright nos fluxos principais |
| Ambiente | Docker |
| Monorepo | pnpm: `apps/web`, `apps/api`, `packages/ui` |
| CI/CD | GitHub Actions |

O Prisma está fixado porque, em 30/11/2026, o npm instala por padrão a 8.0.0-rc.36, que ainda é candidata.

O TypeScript fica no 6.0 porque, em 08/12/2026, o typescript-eslint, o eslint-config-next e o Nest CLI ainda não aceitam o 7. As outras versões estão no [briefing do ticket 2](briefings/2-monorepo-ci.md).

**O que a v1 treina da prioridade 1:** CI/CD, construir APIs REST, testes, Node.js, Docker, PostgreSQL, UX/UI no Figma, Storybook e design system, Vitest, ORM e autenticação com sessão e hash de senha. Da prioridade 2: NestJS, testes de ponta a ponta, Testing Library e acessibilidade.

**O que ela não treina:** AWS, OAuth, JWT, LLM em produto, monitoramento de erros, web performance, React Native, Redis e Terraform.

## Qualidade

- WCAG 2.2 nível AA, com teste automático e checagem manual por teclado em cada tela.
- Lint, tipos, testes, build e Storybook obrigatórios no CI. O CI também falha se o contrato e os tipos do front forem diferentes.
- Logs estruturados e health check na API.
- Performance e monitoramento de erros ficam para a fase seguinte à v1.

## Processo: Spec-Driven Development

| Passo | Como | Resultado |
|---|---|---|
| 1. Esclarecer | `/grill-with-docs`, se houver dúvida em aberto na fase | glossário e ADRs atualizados |
| 2. Especificar | `/to-spec` | arquivo em `docs/specs/`, com critérios de aceite e endpoints, versionado junto do código |
| 3. Dividir | `/to-tickets` | Issues no GitHub, cada uma apontando para o arquivo da spec |
| 4. Explicar | briefing, quando o ticket usa algo que a autora quer aprender | `docs/briefings/` e a escolha de quem implementa |
| 5. Implementar | um ticket por vez: `/implement` quando é o agente, `/tdd` com orientação do agente quando é a autora | um branch por ticket |
| 6. Revisar | `/code-review`, contra os padrões e a spec | PR com o CI verde |
| 7. Entregar | merge feito pela autora | deploy automático, a partir da fase 5 |

- A spec vem antes do código. Um PR que muda comportamento atualiza a spec junto.
- Quando a spec cria ou muda uma tela, o `/to-tickets` inclui um ticket de Figma, com briefing, desenho e aprovação da autora, que bloqueia os tickets que programam essa tela.
- O **briefing** traz o que será feito e por quê, conceitos, alternativas descartadas, passo a passo, como conferir e links oficiais. Se a tecnologia já apareceu, traz só o que é novo. Termina perguntando quem implementa e registra a resposta.
- Antes da primeira spec, `/setup-matt-pocock-skills` configura as Issues e precisa do repositório no GitHub.

## Fases

| Fase | Entrega | O que treina |
|---|---|---|
| 1. Fundação | Repositório, monorepo, Docker com PostgreSQL, CI e um caminho mínimo da tela ao banco, com teste | Docker, CI, NestJS, Prisma, PostgreSQL, OpenAPI, testes, Playwright (fumaça) |
| 2. Design | Identidade, tokens, componentes e telas da v1 no Figma | UX/UI |
| 3. Design system | Tokens e componentes base no Storybook | Storybook, Testing Library, acessibilidade |
| 4. Login | Nome de usuário e senha, sessão, sair e proteção das rotas, só no ambiente local | autenticação, sessões, guards do NestJS |
| 5. Lista diária e deploy | Tarefas do dia, demonstração, limites do login e da demonstração, hospedagem e deploy automático | API REST, ORM, CD, Playwright nos fluxos principais |
| 6. Lista semanal | Semana, atrasadas e adiamentos | modelagem e SQL |
| 7. Pomodoro | Trechos, pausar, encerrar, descanso | regras de tempo e testes |
| 8. Estimado × gasto | Comparação e registro manual | consultas e agregações |

**A v1 está pronta quando** estiver no ar, com todos os critérios das specs passando no CI, e a autora a tiver usado por 14 dias seguidos no lugar do que usa hoje.

**Depois da v1, sem ordem definida:** cadastro com e-mail e código de verificação, recuperação e troca de senha, login com Google, escolha do fuso horário, durações do pomodoro por conta, restaurar tarefa excluída, lista mensal, compromissos, hábitos com porcentagem, registros de aprendizado com categorias e recapitulação, livros, chat com LLM, finanças, módulos por conta, performance e monitoramento, AWS, aplicativo nativo.

## Decisões em aberto

| Decisão | Quando resolver |
|---|---|
| Nome final e cor de destaque | fase 2 |
| Hospedagem e teste do cookie entre front e API | antes da spec da fase 4 |
| Devolver uma tarefa atrasada à mesma semana conta como adiamento? | spec da fase 6 |
| Mudar de dia uma tarefa que ainda não atrasou entra no histórico? | spec da fase 6 |

Pesquisa já feita para a hospedagem: a [Neon](https://neon.com/faqs/free-plan-limits-and-quotas) oferece 1 GB de PostgreSQL grátis. A [Render](https://render.com/docs/free) gratuita suspende a API após 15 minutos sem uso, leva cerca de um minuto para voltar e dá 750 horas por mês. O Next.js precisa de um servidor, porque o [modo estático](https://nextjs.org/docs/app/guides/static-exports) não permite cookies nem repasse de rotas. O [repasse de rotas do Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites) pode simplificar o cookie de login. Nada disso foi testado.
