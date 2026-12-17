# Briefing · #3 /status mostra "API ok"

Ticket: [#3](https://github.com/AnaLuizaCunha/my-planner/issues/3) · Spec: [0001 · Fundação](../specs/0001-fundacao.md), histórias 6, 7, 9, 10, 11, 12, 13, 16, 22 e 24 (sem a parte do banco) · ADRs [0002](../adr/0002-api-separada-em-nestjs-com-front-em-nextjs.md) e [0007](../adr/0007-dados-buscados-no-navegador-com-tanstack-query.md).

Versões conferidas no npm e nas páginas oficiais em 08/12/2026. pnpm, Node.js, TypeScript, Next.js, NestJS, ESLint e Prettier já foram explicados no [briefing do #2](2-monorepo-ci.md). Aqui entra só o que é novo.

## O que será feito e por quê

Este é o primeiro caminho completo do navegador até a API:

```
navegador ──GET /api/health──▶ Next.js (:3000) ──repasse──▶ NestJS (:3001) GET /health
```

- **API**: `GET /health` responde `200` com `{ "status": "ok" }`, e cada requisição gera uma linha de log em JSON.
- **Front**: a página `/status` busca `/api/health` no navegador com TanStack Query e mostra um de três estados: carregando, tudo ok ou API inalcançável.
- **Testes**: os primeiros do repositório. Um da API por HTTP, com a API inteira de pé, e um da página no Vitest, com a rede respondida pelo MSW.
- **CI**: ganha a etapa `pnpm test`.

O banco fica de fora. Ele entra no #4, que acrescenta o campo `database`, o `503` e o estado "banco indisponível". O contrato OpenAPI fica para o #5, e o Storybook para o #6.

O motivo deste ticket vir antes do banco: o [ADR 0007](../adr/0007-dados-buscados-no-navegador-com-tanstack-query.md) aposta que o repasse do Next.js faz front e API parecerem a mesma origem. Se a aposta falhar, é melhor descobrir agora, com um endpoint de três linhas, do que no login da fase 4. E os três tipos de teste que nascem aqui viram o modelo das próximas fases.

## Conceitos

### Health check

Um **health check** é um endpoint que só responde "estou vivo". Ele serve para três públicos: uma pessoa conferindo o ambiente (a página `/status`), os testes e, na fase 5, a hospedagem, que chama esse endereço para saber se o contêiner subiu.

Regras que valem para ele:

- **público**: não pede login. Quando os guards de autenticação chegarem na fase 4, `/health` continua de fora.
- **barato**: não faz trabalho pesado. No #4 ele passa a fazer uma consulta mínima ao banco, com tempo-limite.
- **resposta pequena e estável**: `{ "status": "ok" }` agora; `{ "status": "ok", "database": "ok" }` no #4. O formato vira contrato no #5.

### Controller e módulo de saúde no NestJS

O [briefing do #2](2-monorepo-ci.md#nestjs-em-um-parágrafo) apresentou módulos, controllers e providers. O `/health` usa só os dois primeiros:

```ts
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
```

- `@Controller('health')` define o prefixo da rota, e `@Get()` o método HTTP.
- Um objeto devolvido pelo método vira JSON sozinho.
- Um `GET` responde `200` por padrão. Para outro código, existe `@HttpCode(...)`, que o #4 não vai usar: o `503` sai de uma exceção.

O controller fica num `HealthModule` próprio, importado pelo `AppModule`. Assim o #4 acrescenta a checagem do banco dentro do módulo, sem mexer no resto.

O "Hello World!" do `GET /` (`AppController` e `AppService`) foi gerado pelo `nest new` só para provar que a API subia. Ele sai neste ticket: o `/health` passa a cumprir esse papel.

### Logs estruturados

Um log **estruturado** é uma linha em JSON, e não uma frase solta:

```json
{"level":30,"time":1765222800000,"req":{"id":1,"method":"GET","url":"/health"},"res":{"statusCode":200},"responseTime":3,"msg":"request completed"}
```

Uma frase como `GET /health 200 3ms` é fácil de ler, mas difícil de filtrar. Com JSON, uma ferramenta de logs (ou um `jq` no terminal) responde perguntas como "quais requisições demoraram mais de 1 segundo?" sem adivinhar o formato. É a base da **observabilidade**: logs, métricas e rastros que dizem o que o sistema está fazendo.

O Nest tem dois caminhos:

- **`ConsoleLogger` com `json: true`**: o logger embutido passa a escrever JSON. Mas ele só registra o que o código manda registrar. Ele **não** gera uma linha por requisição.
- **Pino com `nestjs-pino`**: o Pino é a biblioteca de logs em JSON mais usada no Node.js, e a própria documentação do Nest a indica para necessidades além do básico. O `nestjs-pino` liga o `pino-http`, um middleware que escreve uma linha por requisição quando a resposta termina, com método, URL, status e duração (`responseTime`, em milissegundos). Ele também troca o logger do Nest, para que os logs do próprio framework saiam em JSON.

Escolha: **Pino com `nestjs-pino`**. Observabilidade está na prioridade 2 do levantamento e é o que o ticket pede.

A configuração tem três pontos:

1. **Registro uma vez só**, no `AppModule`, com `LoggerModule.forRoot(...)`. A documentação avisa: importar o `LoggerModule` em outro módulo registra o middleware de novo, e cada requisição sai duas vezes no log.
2. **`bufferLogs: true` e `app.useLogger(app.get(Logger))`** no `main.ts`. O Nest escreve logs antes de o módulo de logs existir. Com `bufferLogs`, ele guarda essas linhas e as entrega ao Pino quando ele fica pronto.
3. **Serializers**, funções que escolhem o que entra no log de cada requisição e resposta. Por padrão, o `pino-http` grava todos os cabeçalhos. Na fase 4, isso incluiria o cookie de sessão, e um cookie no log é uma sessão roubável. Então os serializers ficam só com o que o ticket pede: `id`, `method` e `url` da requisição, e `statusCode` da resposta. A duração já vem fora deles, em `responseTime`.

Nos testes, o nível do log fica em `silent`, para a saída do Vitest não se misturar com JSON. O Vitest define `NODE_ENV=test`, e a configuração lê isso.

Sobre "rota": o `pino-http` grava a URL pedida (`/health`, ou `/tasks/42?x=1` no futuro), e não o molde da rota (`/tasks/:id`). Para este ticket, as duas coisas coincidem. Se no futuro for preciso agrupar por molde, dá para acrescentar um campo próprio.

### Repasse de rotas do Next.js

O **repasse** (`rewrites`, no `next.config.ts`) faz o servidor do Next encaminhar uma requisição a outro endereço e devolver a resposta como se fosse dele:

```ts
const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }];
  },
};
```

- `:path*` captura o resto do caminho. `/api/health` vira `http://localhost:3001/health`. O prefixo `/api` existe só do lado do front. A API não sabe dele.
- O navegador vê só `localhost:3000`. Não há segunda origem, e por isso não há **CORS**, o mecanismo que o navegador usa para bloquear chamadas a outro domínio. Na fase 4, o cookie de sessão vai junto sozinho, porque para o navegador é tudo o mesmo site.
- Diferente de um **redirect**, que manda o navegador ir a outro endereço, o repasse acontece dentro do servidor. A barra de endereço e a aba de rede mostram `/api/health`.

**A variável `API_URL`** é só do servidor do Next, sem o prefixo `NEXT_PUBLIC_`. Variáveis com esse prefixo são copiadas para o JavaScript que vai ao navegador, e o navegador não deve nem saber o endereço da API.

Quando a variável não existe, o endereço cai em `http://localhost:3001`, a porta da API em desenvolvimento. O `pnpm dev` funciona sem configurar nada, e o arquivo de exemplo das variáveis chega no #4. O Dockerfile do #7 define o valor de verdade.

Um cuidado, que a página oficial não detalha: o `next.config.ts` é lido no `next build`, e os repasses ficam gravados no resultado do build. Na prática, o valor de `API_URL` que vale é o do momento do build, e não o do `next start`. Isso importa no #7, quando o build acontece dentro do Docker. O passo 13 confere esse comportamento.

Quando a API está fora do ar, o repasse não consegue entregar a requisição, e quem responde é o próprio Next, com um erro que não é o JSON da API. Por isso o front confere o formato da resposta, e não só se ela chegou.

### TanStack Query

O **TanStack Query** guarda e atualiza no navegador os dados que vêm do servidor. Você descreve **o que** buscar, e ele cuida de **quando**: estado de carregando, erro, novas tentativas, cache e nova busca quando a aba volta ao foco.

As peças:

- **`QueryClient`**: o cache. Existe um por aba do navegador.
- **`QueryClientProvider`**: entrega o cliente aos componentes. Fica num componente `providers.tsx` marcado com `'use client'`, usado pelo `layout.tsx`. A documentação recomenda criar o cliente do navegador uma vez só, fora do componente, e não com `useState`.
- **`useQuery({ queryKey, queryFn })`**: a consulta. A `queryKey` (`['health']`) identifica os dados no cache. A `queryFn` busca e devolve os dados, ou lança um erro.
- **o resultado**: `isPending` (ainda sem dados), `isError` (a busca falhou) e `data`.

Três comportamentos padrão que afetam `/status`:

- **novas tentativas**: uma consulta que falha é repetida 3 vezes, esperando 1 s, 2 s e 4 s. Só depois disso ela vira erro. Para uma página de diagnóstico, é tempo demais para mostrar "API inalcançável". O cliente da aplicação passa a usar `retry: 1` como padrão: uma tentativa extra cobre um soluço da rede e não esconde uma API fora do ar. O padrão vale também para as consultas das próximas fases, e uma consulta que precise de outro valor declara o seu.
- **nova busca ao voltar à aba** (`refetchOnWindowFocus`): ao voltar para a aba, `/status` confere de novo. Para esta página, é o que se quer.
- **`signal`**: a `queryFn` recebe um `AbortSignal`, que o Query aciona quando a consulta deixa de ser necessária. Repassado ao `fetch`, ele cancela a requisição de verdade.

### Tempo esgotado com `AbortSignal`

O `fetch` não tem tempo-limite próprio. Sem um, uma API que aceita a conexão e não responde deixa a página em "carregando" para sempre. A solução é juntar dois sinais de cancelamento:

```ts
const response = await fetch('/api/health', {
  signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
});
```

- `AbortSignal.timeout(5000)` cancela depois de 5 segundos.
- `AbortSignal.any([...])` cancela quando **qualquer um** dos dois cancelar: o tempo-limite ou o próprio Query.

5 segundos é bem mais que um `/health` local leva e bem menos que alguém espera olhando a tela. Com `retry: 1`, o pior caso até "API inalcançável" é perto de 11 segundos.

### "API inalcançável" cobre três falhas

A `queryFn` lança um erro em cada uma, e todas acabam no mesmo `isError`:

| Falha | Como aparece no `fetch` |
|---|---|
| falha de rede | o `fetch` rejeita com `TypeError` |
| tempo esgotado | o `fetch` rejeita com `TimeoutError` |
| resposta fora do formato | o `fetch` resolve, mas o status não é `200`, o corpo não é JSON ou o JSON não tem `status: "ok"` |

O último caso cobre a API fora do ar atrás do repasse: o navegador recebe uma resposta, só que do Next, e não da API.

A conferência do formato é uma função pequena que olha o JSON recebido e só aceita `{ status: "ok" }`. O TypeScript sozinho não faz isso, porque os tipos somem quando o código roda. No #5, o tipo da resposta passa a vir do contrato, e essa função continua sendo a defesa contra o que chega de fato pela rede.

### Tela e página

O ticket separa duas partes, e o motivo aparece no #6:

- **a tela** (`StatusScreen`) recebe o estado por props (`'loading' | 'ok' | 'unreachable'`) e só desenha. Não sabe que existe API nem TanStack Query. É ela que vai para o Storybook, em uma story por estado.
- **a página** (`StatusPage`) faz a consulta, traduz o resultado em um dos três estados e entrega à tela.

A página precisa de `'use client'`, porque `useQuery` é um hook e só roda no navegador. O arquivo de rota `app/status/page.tsx` continua um Server Component, que define o título da aba (`Status · My Planner`) e só renderiza a `StatusPage`. Um título por página é um critério da WCAG (2.4.2).

### Acessibilidade de um texto que muda sozinho

Quem enxerga percebe o texto trocando de "carregando" para "API ok". Um leitor de tela não percebe, a menos que o texto esteja numa **região ao vivo** (*live region*).

- `role="status"` cria uma região ao vivo educada: o leitor de tela lê a mudança quando termina o que estava falando, sem interromper.
- A região precisa **já existir** na página antes de o texto mudar. Se o elemento inteiro nasce junto com o texto novo, muitos leitores de tela não anunciam nada. Por isso a tela desenha sempre o mesmo elemento com `role="status"` e troca só o texto dentro dele.
- O estado está no texto ("API ok", "API inalcançável"), não na cor. Uma cor ou um ícone pode vir junto, mas a frase sozinha precisa bastar.

Textos dos estados:

| Estado | Texto |
|---|---|
| carregando | Verificando a API… |
| tudo ok | API ok |
| API inalcançável | API inalcançável |

Sobre o teclado: a tela não tem botões nem links. O critério se cumpre ao conferir que o Tab percorre a página sem prender o foco em lugar nenhum e que nada só funciona com o mouse.

### Testes automatizados

Os dois testes deste ticket seguem a regra da spec: verificar o que se vê de fora (a resposta HTTP, o texto na tela) e não como o código chega lá.

**Vitest** é o executor de testes: encontra os arquivos de teste, roda e mostra o resultado. Usa o mesmo Vite que transforma o código, então entende TypeScript e JSX sem configuração extra. Os dois apps usam o Vitest 5, e cada um tem o seu `vitest.config.ts`.

As funções básicas, importadas de `vitest`:

```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
```

O Nest gera projetos com `globals: true`, que deixa `describe` e `it` disponíveis sem importar. Aqui eles são importados, como qualquer outra função. O arquivo fica mais claro e o TypeScript não precisa de tipos globais extras.

**Teste da API por HTTP** (`apps/api/test/health.e2e-spec.ts`):

- `Test.createTestingModule({ imports: [AppModule] }).compile()` monta a API inteira, com o módulo de logs, como em produção.
- `app = moduleRef.createNestApplication()` e `await app.init()` sobem o servidor HTTP sem ocupar uma porta fixa.
- O **Supertest** faz a requisição de verdade: `request(app.getHttpServer()).get('/health').expect(200)`.
- `await app.close()` no fim derruba tudo.

O ESM do Nest e os decorators têm um detalhe: o Vite precisa gerar os metadados que o `emitDecoratorMetadata` geraria, senão a injeção de dependência falha nos testes. O projeto ESM gerado pelo Nest 12 não traz plugin para isso, mas a receita de SWC da documentação do Nest manda usar o `unplugin-swc`. O `HealthController` deste ticket não recebe dependências, então o problema não aparece agora. No #4, quando o controller receber o serviço do Prisma, o teste mostra se o plugin é necessário. Se for, ele entra naquele ticket.

**Teste da página no Vitest** (`apps/web/src/features/status/status-page.test.tsx`):

- **jsdom** imita o navegador dentro do Node: `document`, `window`, eventos. O Vitest roda os testes do front nesse ambiente (`environment: 'jsdom'`).
- **Testing Library** desenha o componente (`render`) e procura elementos como uma pessoa procuraria: pelo papel e pelo texto. A ordem recomendada começa por `getByRole`, e um `data-testid` é o último recurso. Aqui, `findByRole('status')` acha a região ao vivo, e o teste confere o texto dentro dela. As variantes `findBy...` esperam até 1 segundo o elemento aparecer, o que cobre a consulta assíncrona.
- **MSW** (Mock Service Worker) intercepta as requisições do `fetch` no nível da rede e responde com o que o teste definir. O código da página roda inteiro, com o TanStack Query de verdade. Só a API é de mentira.

```ts
server.use(http.get('/api/health', () => HttpResponse.json({ status: 'ok' })));
```

Cada teste da página cria o seu `QueryClient`, com `retry: false`, para o cache de um teste não vazar no outro e para a falha aparecer na hora. Uma opção escrita na própria consulta venceria o padrão do cliente. Por isso o `retry: 1` fica no cliente da aplicação (o `providers.tsx`) e não no `useHealthQuery`, e o teste consegue trocá-lo.

O MSW 3 trouxe mudanças em relação aos tutoriais do MSW 2:

- `onUnhandledRequest` virou `onUnhandledFrame`. Com `server.listen({ onUnhandledFrame: 'error' })`, uma requisição sem resposta definida faz o teste falhar, em vez de ir à rede de verdade.
- `delay` passou a vir de `msw/utils/delay`. `await delay('infinite')` deixa a resposta pendente para sempre, que é como o teste prende a página em "carregando".
- `HttpResponse.error()` simula uma falha de rede.
- os exemplos da documentação importam `http` e `HttpResponse` de `msw/http`, e não da raiz `msw`.

O ciclo padrão fica num arquivo de setup do Vitest: `server.listen()` antes de todos os testes, `server.resetHandlers()` depois de cada um e `server.close()` no fim.

Um ponto a conferir no primeiro teste: a página chama `fetch('/api/health')`, um endereço relativo. No navegador, ele se resolve contra o endereço da página. No Node, o `fetch` não aceita endereço relativo. A documentação do MSW diz que resolve endereços relativos contra `location.href`, que o jsdom define, mas não diz se isso vale para o `fetch` do Node. Se o teste falhar com erro de URL, a correção é montar o endereço com `new URL('/api/health', window.location.origin)` na `queryFn`, que funciona igual no navegador.

**Casos da página:**

| Caso | Resposta do MSW | Texto esperado |
|---|---|---|
| carregando | `delay('infinite')` | Verificando a API… |
| tudo ok | `200` com `{ status: 'ok' }` | API ok |
| falha de rede | `HttpResponse.error()` | API inalcançável |
| fora do formato | `200` com `{ foo: 'bar' }` | API inalcançável |
| erro do repasse | `500` com texto puro | API inalcançável |

O tempo esgotado não ganha teste automático. Testá-lo exigiria esperar 5 segundos de verdade ou relógios falsos, que não controlam o `AbortSignal.timeout` do Node e confundem a espera do Testing Library. Ele é conferido à mão no passo 13.

## Alternativas descartadas

- **`ConsoleLogger` com `json: true` e um middleware próprio para medir a duração**: dispensaria duas dependências, mas reinventa o que o `pino-http` já faz, e o Pino é o que aparece nas vagas e nas ferramentas de logs.
- **`pino-pretty` no desenvolvimento**: deixaria os logs legíveis no terminal, mas faria o desenvolvimento escrever um formato diferente da produção. Se quiser ler bonito, dá para canalizar a saída: `pnpm --filter @my-planner/api dev | pnpm dlx pino-pretty`.
- **`@nestjs/terminus`**, o módulo oficial de health check do Nest: o formato de resposta dele (`{ status, info, error, details }`) não é o que a spec define, e ele faria sentido com várias dependências para checar. Com zero agora e uma no #4, um controller próprio é mais simples.
- **`API_URL` obrigatória, com erro se faltar**: protege contra um build de produção apontando para `localhost`, mas obriga a configurar a variável para rodar `pnpm dev` e `pnpm build` antes de existir o arquivo de exemplo. O risco que sobra é pego pela própria `/status` e pelo teste de fumaça do #7.
- **Route Handler** (`app/api/health/route.ts`) chamando a API: proibido pelo [ADR 0007](../adr/0007-dados-buscados-no-navegador-com-tanstack-query.md), e seria uma segunda camada para cada endpoint.
- **`useEffect` com `fetch`**: funciona para uma página, mas o carregando, o erro, as novas tentativas e o cancelamento ficariam escritos à mão, e o TanStack Query é a decisão do projeto.
- **Zod** para conferir o formato da resposta: vale a pena com respostas grandes. Para um campo só, uma função de dez linhas basta, e o #5 traz os tipos do contrato.
- **`retry` padrão (3 tentativas)**: com o tempo-limite de 5 s, seriam perto de 27 segundos para mostrar "API inalcançável".
- **Botão "verificar de novo"**: não está no ticket, e a nova busca ao voltar à aba já cobre o uso.
- **`happy-dom`** no lugar do jsdom: é mais rápido, mas o jsdom é o que a documentação do Next.js e do Testing Library usam, e tem comportamento mais completo.
- **`@testing-library/jest-dom`** (matchers como `toBeInTheDocument`): o `findByRole` já falha quando o elemento não aparece, e o texto se confere com `expect(regiao.textContent).toBe('API ok')`. Fica para o design system, onde vai ter mais uso.
- **`vite-tsconfig-paths`**, que a página do Next.js indica: o Vite 8 lê os aliases do `tsconfig` sozinho com `resolve.tsconfigPaths: true`, como o template do Nest já faz.
- **Um `vitest.config.ts` na raiz com `projects`**: rodaria os dois apps num processo só, mas o `pnpm -r run test` segue o mesmo padrão do `typecheck` e do `build`.
- **`@tanstack/eslint-plugin-query`**: ajuda quando há muitas consultas. Com uma, não paga a configuração.

## Versões

| Pacote | App | Versão | Observação |
|---|---|---|---|
| `nestjs-pino` | api | 5.3.2 | Aceita Nest 12, Pino 10 e `pino-http` 11. |
| `pino` | api | 10.4.0 | |
| `pino-http` | api | 11.0.0 | |
| `@nestjs/testing` | api | 12.6.3 | Mesma versão do Nest. |
| `supertest` e `@types/supertest` | api | 7.3.2 e 7.2.1 | |
| `vitest` | os dois, no catálogo | 5.1.2 | |
| `vite` | os dois, no catálogo | 8.4.4 | O Vitest 5 pede o Vite como dependência própria do app. Atualizada na implementação. |
| `@tanstack/react-query` | web | 5.108.7 | Atualizada na implementação. A 5.108.8 saiu no dia. |
| `msw` | web | 3.0.11 | Atualizada na implementação. |
| `@vitejs/plugin-react` | web | 6.3.1 | Pede Vite 8. |
| `jsdom` | web | 31.0.1 | |
| `@testing-library/react` e `@testing-library/dom` | web | 16.3.3 e 10.4.2 | |

As três versões marcadas "saiu hoje" foram publicadas há menos de 24 horas e o pnpm recusaria. Na implementação, confira de novo com `npm view <pacote> version` (fora da pasta do projeto, porque o `devEngines` faz o npm recusar o comando lá dentro) e use a mais nova que já tiver um dia.

## Passo a passo

1. **Branch**: já existe, `feat/3-status-api-ok`.
2. **Catálogo**: some `vitest: 5.1.2` e `vite: 8.4.1` ao `pnpm-workspace.yaml`.
3. **API, health**:
   - apague `app.controller.ts` e `app.service.ts` e tire os dois do `AppModule`
   - crie `src/health/health.controller.ts` e `src/health/health.module.ts`, e importe o `HealthModule` no `AppModule`
4. **API, logs**:
   - `pnpm --filter @my-planner/api add -E nestjs-pino pino pino-http`
   - no `AppModule`, `LoggerModule.forRoot({ pinoHttp: { level, serializers } })`, com `level` em `silent` quando `NODE_ENV` for `test` e `info` nos outros casos, e os serializers da seção de Conceitos
   - no `main.ts`, `NestFactory.create(AppModule, { bufferLogs: true })` e `app.useLogger(app.get(Logger))`, com o `Logger` vindo de `nestjs-pino`
   - se o `pnpm install` parar em scripts de instalação, decida em `allowBuilds`, com o motivo no YAML
5. **API, teste**:
   - `pnpm --filter @my-planner/api add -DE @nestjs/testing supertest @types/supertest` e `vitest` e `vite` com `catalog:`
   - crie `vitest.config.ts` com `include: ['test/**/*.e2e-spec.ts']` e `resolve.tsconfigPaths: true`
   - inclua `test` no `include` do `tsconfig.json` da API, para o `typecheck` e o lint enxergarem o teste. O `tsconfig.build.json` já exclui `test`, então o build não muda.
   - escreva o teste primeiro, veja falhar (o `/health` ainda devolve 404 se o passo 3 não estiver feito) e depois verde
   - script `"test": "vitest run"`
6. **Web, repasse**: no `next.config.ts`, a função `rewrites` e a `API_URL` com o valor padrão, como em Conceitos.
7. **Web, TanStack Query**:
   - `pnpm --filter @my-planner/web add -E @tanstack/react-query`
   - crie `src/app/providers.tsx` (`'use client'`) com o cliente criado uma vez no navegador e `retry: 1` nas `defaultOptions`
   - envolva o `children` do `layout.tsx` com `<Providers>`
8. **Web, tela e página**, em `src/features/status/`:
   - `health-query.ts`: a `queryFn` (com `AbortSignal.any` e o tempo-limite de 5 s), a conferência do formato e o hook `useHealthQuery`
   - `status-screen.tsx`: a tela, só com a prop `state`, um `<h1>Status</h1>` e o `<p role="status">` com o texto do estado
   - `status-page.tsx` (`'use client'`): chama `useHealthQuery`, traduz para o estado e renderiza a tela
   - `src/app/status/page.tsx`: exporta `metadata` com o título e renderiza `<StatusPage />`
9. **Web, teste**:
   - `pnpm --filter @my-planner/web add -DE msw jsdom @vitejs/plugin-react @testing-library/react @testing-library/dom` e `vitest` e `vite` com `catalog:`
   - `vitest.config.ts` com `plugins: [react()]`, `resolve.tsconfigPaths: true`, `environment: 'jsdom'` e `setupFiles`
   - `src/test/msw-server.ts` com o `setupServer()` sem respostas padrão, e `src/test/setup.ts` com o ciclo `listen` / `resetHandlers` / `close`. Cada teste define a resposta de que precisa com `server.use(...)`.
   - um auxiliar que desenha a `StatusPage` dentro de um `QueryClientProvider` novo, com `retry: false`
   - os cinco casos da tabela de Conceitos, cada um escrito antes do código que o faz passar, quando possível
   - script `"test": "vitest run"`
10. **Raiz**: script `"test": "pnpm -r run test"`, e `.vitest/` no `.gitignore` (o Vitest 5 grava artefatos lá).
11. **CI**: um passo `- run: pnpm test` depois do `typecheck` e antes do `build`. Teste falhando deve parar o CI antes do passo mais demorado.
12. **README**: os comandos da raiz ganham o `pnpm test`, nas duas línguas.
13. **Conferência manual** (ver "Como conferir").
14. **PR** apontando para o #3, com o CI verde.

## Como conferir

- `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm build` passam na raiz.
- Prova de que os testes pegam erro: troque `'ok'` por `'okay'` no `HealthController`. O teste da API falha. O da página continua verde, porque a rede dele é simulada e não sabe da mudança. É exatamente a lacuna que o contrato do #5 fecha. Desfaça.
- Com `pnpm dev`:
  - http://localhost:3000/status mostra "API ok".
  - Na aba Rede das ferramentas do navegador, a requisição vai para `localhost:3000/api/health`. Nenhuma vai para a porta 3001.
  - O terminal da API mostra uma linha JSON por requisição, com `method`, `url`, `statusCode` e `responseTime`, e sem `headers`.
  - http://localhost:3000/api/health no navegador mostra o JSON da API.
- **API fora do ar**: pare só a API e recarregue `/status`. Depois de "Verificando a API…", aparece "API inalcançável".
- **Tempo esgotado**: com a API parada, suba na porta 3001 um servidor que aceita a conexão e nunca responde:

  ```powershell
  node -e "require('http').createServer(() => {}).listen(3001)"
  ```

  `/status` fica em "Verificando a API…" por volta de 11 segundos (duas tentativas de 5 s, mais 1 s entre elas) e depois mostra "API inalcançável".
- **`API_URL` no build**: rode `next build` com `API_URL` apontando para uma porta errada e `next start` com a certa. Se `/status` mostrar "API inalcançável", o valor ficou gravado no build. Anote o resultado no PR, porque ele decide como o Dockerfile do #7 recebe a variável.
- **Leitor de tela**: com o NVDA (grátis, Windows) ou o Narrador (`Win + Ctrl + Enter`), recarregue `/status`. A mudança de "Verificando a API…" para "API ok" é anunciada sem você mover o foco.
- **Teclado**: na `/status`, Tab e Shift+Tab percorrem a página e voltam à barra do navegador sem travar.

## Documentação consultada

- NestJS: [controllers](https://docs.nestjs.com/controllers), [testes](https://docs.nestjs.com/fundamentals/testing), [logger](https://docs.nestjs.com/techniques/logger), [SWC e Vitest](https://docs.nestjs.com/recipes/swc)
- Logs: [nestjs-pino](https://github.com/iamolegga/nestjs-pino), [Pino](https://getpino.io/), [pino-http](https://github.com/pinojs/pino-http)
- Next.js: [rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites), [variáveis de ambiente](https://nextjs.org/docs/app/guides/environment-variables), [Vitest com Next.js](https://nextjs.org/docs/app/guides/testing/vitest)
- TanStack Query: [configuração no App Router](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr), [testes](https://tanstack.com/query/latest/docs/framework/react/guides/testing), [cancelamento](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation), [novas tentativas](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries)
- MSW: [integração com Node.js](https://mswjs.io/docs/integrations/node), [migração do 2.x para o 3.x](https://mswjs.io/docs/migrations/2.x-to-3.x), [`HttpResponse`](https://mswjs.io/docs/api/http-response), [`delay`](https://mswjs.io/docs/api/delay), [`server.use`](https://mswjs.io/docs/api/setup-server/use), [interceptar requisições](https://mswjs.io/docs/http/intercepting-requests)
- Vitest: [primeiros passos](https://vitest.dev/guide/), [migração para o Vitest 5](https://vitest.dev/guide/migration), [projects](https://vitest.dev/guide/projects)
- Testing Library: [prioridade das consultas](https://testing-library.com/docs/queries/about/#priority), [consultas assíncronas](https://testing-library.com/docs/dom-testing-library/api-async)
- Web: [`AbortSignal.timeout` e `AbortSignal.any`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal), [`role="status"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role), [WCAG 2.2: 2.4.2 título da página e 4.1.3 mensagens de status](https://www.w3.org/TR/WCAG22/)

## Quem implementa

O agente, por escolha da autora em 17/12/2026.
