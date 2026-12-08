# 0001 · Fundação

Fase 1 de [docs/projeto.md](../projeto.md). Esta fase não implementa nenhuma regra do planner (T, P ou C). Ela monta o caminho por onde todas as regras vão passar: navegador → front → API → banco, com testes e CI.

## Problema

O repositório só tem documentos. Antes de qualquer tela do planner, falta o esqueleto em que as fases seguintes vão se apoiar:
- um monorepo com front e API
- um banco que sobe com um comando
- um contrato entre front e API que não deixa os dois discordarem
- um CI que barra o PR quebrado

Sem isso, a fase 4 teria que aprender login, NestJS, Prisma, Docker e CI ao mesmo tempo. E a principal aposta da arquitetura nunca teria sido provada: o repasse de rotas do Next.js até a API ([ADR 0007](../adr/0007-dados-buscados-no-navegador-com-tanstack-query.md)).

## Solução

Uma fatia fina que atravessa todas as camadas. A página técnica `/status` mostra se a API e o banco estão no ar.
- O navegador chama o endereço do front.
- O repasse do Next.js leva a chamada à API em NestJS.
- A API consulta o PostgreSQL pelo Prisma e responde pelo contrato OpenAPI.

Tudo sobe com Docker. Cada PR passa por lint, tipos, testes, build, Storybook, checagem do contrato e um teste de fumaça de ponta a ponta. A página nasce genérica, sem Figma, e continua no projeto como página interna ([Design](../projeto.md#design)).

## Histórias

1. Como autora, quero clonar o repositório e subir o banco com um comando, para começar a trabalhar sem instalar PostgreSQL na máquina.
2. Como autora, quero rodar front e API em modo de desenvolvimento com um comando na raiz, para não abrir um terminal por app.
3. Como autora, quero que o monorepo fixe as versões de Node.js e pnpm, para que minha máquina, o CI e os contêineres usem as mesmas.
4. Como autora, quero um arquivo de exemplo com todas as variáveis de ambiente, para saber o que configurar sem ler o código.
5. Como autora, quero que nenhuma senha ou segredo entre no repositório, porque ele é público.
6. Como autora, quero abrir `/status` e ver se a API e o banco estão no ar, para conferir o ambiente em segundos.
7. Como autora, quero ver "carregando" em `/status` enquanto a API acorda, para não confundir lentidão com falha.
8. Como autora, quero que `/status` mostre "banco indisponível" quando só o banco cair, para saber onde está o problema.
9. Como autora, quero que `/status` mostre "API inalcançável" quando a API não responder, para separar esse caso do banco fora.
10. Como pessoa que usa leitor de tela, quero que o resultado de `/status` seja anunciado em texto, e não só por cor, para entender o estado sem enxergar a tela.
11. Como pessoa que usa teclado, quero navegar em `/status` sem mouse, com foco visível, porque toda tela segue a WCAG 2.2 AA.
12. Como autora, quero que o navegador fale só com o endereço do front, para que o cookie de sessão da fase 4 funcione sem CORS.
13. Como autora, quero que a API tenha um endpoint de saúde que diga se o banco responde, para usá-lo em `/status`, nos testes e depois na hospedagem.
14. Como autora, quero que a API continue respondendo quando o banco cair, para que a falha apareça como 503 e não como API fora.
15. Como autora, quero que a checagem do banco tenha um tempo-limite curto, para que `/status` não fique carregando para sempre.
16. Como autora, quero logs estruturados de cada requisição da API, para depurar sem adivinhar.
17. Como autora, quero que a API publique um contrato OpenAPI com o endpoint de saúde, para que o front dependa do contrato e não do código da API.
18. Como autora, quero que os tipos do front sejam gerados do contrato, para que uma mudança na API quebre a compilação do front em vez de quebrar em produção.
19. Como autora, quero que o CI falhe se o contrato versionado e os tipos gerados estiverem diferentes, para que ninguém esqueça de regenerar.
20. Como autora, quero o Prisma configurado e o fluxo de migrações funcionando, para que a fase 4 só precise criar a primeira tabela.
21. Como autora, quero ver a tela de `/status` nos seus quatro estados no Storybook, para conferir a tela sem subir a API.
22. Como autora, quero que a tela de `/status` só receba dados por props, para que ela seja exibida no Storybook e a busca de dados fique numa camada separada.
23. Como autora, quero um teste da API com PostgreSQL real em contêiner, para confiar que a consulta ao banco funciona de verdade.
24. Como autora, quero um teste da página `/status` com a busca de dados real e a API simulada na rede, para cobrir os quatro estados sem subir nada.
25. Como autora, quero um teste de fumaça que abra `/status` no navegador com tudo rodando em contêineres, para provar que o repasse do Next.js leva até a API.
26. Como autora, quero que cada PR rode lint, tipos, testes, build, Storybook, checagem do contrato e o teste de fumaça, para que só código verde chegue à `main`.
27. Como autora, quero que o CI também rode a cada merge na `main`, para saber que a `main` continua verde.
28. Como autora, quero proteger a `main` para que só entre PR com o CI verde, para não quebrá-la por descuido.
29. Como autora, quero um Dockerfile para o front e outro para a API, para usá-los no teste de fumaça e depois no deploy da fase 5.
30. Como visitante do repositório, quero um README em português e em inglês que explique o projeto e como rodá-lo, para entender o projeto sem perguntar.
31. Como agente, quero comandos na raiz para instalar, testar, checar tipos e gerar o contrato, para executar o fluxo de `/implement` sem descobrir comandos a cada ticket.

## Decisões de implementação

**Monorepo**
- Workspaces do pnpm com dois apps: o front em Next.js e a API em NestJS. O pacote do design system nasce na fase 3, quando houver o que pôr nele.
- Versões de Node.js e pnpm fixadas no próprio repositório. As versões exatas de cada ferramenta, e se funcionam juntas (como TypeScript 7 com NestJS), são decididas no briefing.
- TypeScript estrito nos dois apps.
- Um linter e um formatador para o monorepo inteiro, escolhidos no briefing.
- Comandos na raiz para desenvolvimento, lint, tipos, testes, build, Storybook, geração do contrato e teste de fumaça.

**Ambiente**
- O Docker Compose sobe o PostgreSQL para desenvolvimento. Um segundo perfil sobe front, API e banco a partir dos Dockerfiles, para o teste de fumaça.
- A configuração vem de variáveis de ambiente, com um arquivo de exemplo versionado e o arquivo real ignorado pelo Git. A API falha ao iniciar se faltar uma variável obrigatória.

**API**
- Endpoint de saúde `GET /health`, público, sem autenticação:
  - banco respondeu: `200` com `{ "status": "ok", "database": "ok" }`
  - banco não respondeu dentro do tempo-limite: `503` com `{ "status": "degraded", "database": "unavailable" }`
- A checagem é uma consulta mínima ao banco pelo Prisma, com tempo-limite curto, definido no briefing.
- Logs estruturados em JSON, uma linha por requisição, com método, rota, status e duração.
- Prisma fixado em 7.10.1, conectado e com o fluxo de migrações pronto. Nenhuma tabela do planner nesta fase: a primeira chega com a conta, na fase 4.

**Contrato**
- A API gera o OpenAPI a partir do código, e o arquivo é versionado no repositório.
- Os tipos do front são gerados desse arquivo. O CI regenera os dois e falha se houver diferença.

**Front**
- Next.js com App Router, só interface ([ADR 0002](../adr/0002-api-separada-em-nestjs-com-front-em-nextjs.md)).
- O repasse de rotas leva o prefixo `/api` à API, cujo endereço vem de uma variável de ambiente. O navegador nunca chama a API direto.
- TanStack Query no navegador. Nenhum Route Handler ou Server Action busca dados ([ADR 0007](../adr/0007-dados-buscados-no-navegador-com-tanstack-query.md)).
- `/status` tem duas partes:
  - a **tela**, que só recebe por props um de quatro estados: carregando, tudo ok, banco indisponível, API inalcançável
  - a **página**, que faz a consulta e entrega o estado à tela
- "API inalcançável" cobre falha de rede, tempo esgotado e resposta do repasse sem o formato do contrato. Um `503` no formato do contrato é "banco indisponível".
- A tela usa texto para cada estado, com uma região anunciada ao leitor de tela, e não depende de cor. Sem tokens nem Figma nesta fase.
- O Storybook é configurado no front, com uma story por estado da tela.

**CI/CD**
- GitHub Actions em todo PR e em todo push na `main`: instalar, lint, tipos, testes do front, testes da API com PostgreSQL, build dos dois apps, build do Storybook, checagem do contrato e teste de fumaça.
- A proteção da `main` exige o CI verde. Quem ativa é a autora, nas configurações do GitHub.
- Deploy fica para a fase 5.

## Decisões de teste

Um bom teste aqui verifica comportamento visível de fora: a resposta HTTP, o texto na tela, a página no navegador. Ele não verifica como o código chega lá. Nada é simulado por dentro da API, e a única simulação no front é a rede.

| Ponto de teste | O que sobe | Casos |
|---|---|---|
| API por HTTP | a API inteira, com PostgreSQL real em contêiner | banco no ar → `200` com tudo ok; banco fora → `503` e `database: "unavailable"`, com a API respondendo; o OpenAPI publicado descreve `GET /health` com as duas respostas |
| Página `/status` no Vitest | a página com a consulta real do TanStack Query e a rede respondida por MSW | carregando; tudo ok; banco indisponível (`503` no contrato); API inalcançável (falha de rede e resposta fora do contrato) |
| Fumaça de ponta a ponta | front, API e banco pelo Docker Compose, com Playwright | abrir `/status` e ver API e banco ok |

- A tela só com props aparece no Storybook nos quatro estados, sem teste próprio nesta fase.
- A checagem do contrato é uma etapa do CI, não um teste.
- Não há testes anteriores no repositório. Estes três viram o modelo das fases seguintes.

## Fora do escopo

- Qualquer regra do planner: tarefas, pomodoro, contas, login, sessão e conta de demonstração.
- Tabelas do planner no banco.
- Design: tokens, componentes, Figma e o pacote do design system.
- Hospedagem, deploy e o teste do cookie entre front e API hospedados.
- Playwright além do teste de fumaça.
- Performance, monitoramento de erros e alertas.

## Notas

- O Playwright passa a entrar na fase 1, só com o teste de fumaça. Os fluxos principais continuam na fase 5.
- Quase tudo aqui é tecnologia nova para a autora, então os tickets desta spec terão briefing antes do código.
- Ordem natural dos tickets: monorepo e CI mínimo → banco e API com `GET /health` → contrato e tipos gerados → página `/status` com Storybook → Dockerfiles e teste de fumaça. Quem fecha a ordem é o `/to-tickets`.
