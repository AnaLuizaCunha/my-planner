# Briefing · #4 Banco no ar e "banco indisponível" em /status

Ticket: [#4](https://github.com/AnaLuizaCunha/my-planner/issues/4) · Spec: [0001 · Fundação](../specs/0001-fundacao.md), histórias 1, 4, 5, 8, 13, 14, 15, 20, 23 e 26 (só a parte dos testes da API com PostgreSQL).

Versões conferidas no npm e nas páginas oficiais em 17/12/2026. pnpm, NestJS, Vitest, Supertest, TanStack Query, MSW e o GitHub Actions já foram explicados nos briefings do [#2](2-monorepo-ci.md) e do [#3](3-status-api-ok.md). Aqui entra só o que é novo.

## O que será feito e por quê

O caminho do #3 ganha a última camada:

```
navegador ──▶ Next.js (:3000) ──repasse──▶ NestJS (:3001) GET /health ──Prisma──▶ PostgreSQL (:5432, Docker)
```

- **Ambiente**: um `compose.yaml` na raiz sobe o PostgreSQL com `pnpm db:up`. Um `.env.example` versionado lista as variáveis, e o `.env` real fica fora do Git.
- **API**: as variáveis são validadas na partida. Falta uma obrigatória, a API não sobe. O Prisma entra conectado ao banco, com o fluxo de migrações pronto e nenhuma tabela.
- **`GET /health`**: faz um `SELECT 1` com tempo-limite de 2 segundos. Banco respondeu: `200` com `{ "status": "ok", "database": "ok" }`. Banco fora ou lento: `503` com `{ "status": "degraded", "database": "unavailable" }`.
- **Front**: `/status` ganha o quarto estado, "banco indisponível".
- **Testes**: a API é testada contra um PostgreSQL de verdade, que o próprio teste sobe num contêiner, e contra um "banco" que nunca responde.
- **CI**: os testes da API passam a rodar com PostgreSQL. O `pnpm test` que já existe dá conta, sem passo novo.

O motivo de o banco entrar agora, ainda sem tabela: na fase 4, a primeira tabela (a conta) vai chegar junto com login, sessão e hash de senha. Se o Prisma, o Docker e o teste com banco real já estiverem funcionando, a fase 4 só cria a tabela.

## Conceitos

### PostgreSQL num contêiner

Um **contêiner** é um processo isolado que roda a partir de uma **imagem**, um pacote com o programa e tudo de que ele precisa. A imagem oficial `postgres` traz o PostgreSQL pronto. Ninguém instala nada na máquina além do Docker.

Três coisas que a imagem pede:

- **variáveis**: `POSTGRES_PASSWORD` é a única obrigatória. `POSTGRES_USER` cria o usuário (padrão `postgres`) e `POSTGRES_DB` cria o banco (padrão: o nome do usuário). Elas só valem na primeira vez, quando a pasta de dados está vazia. Trocar a senha no `.env` depois não muda a senha do banco que já existe.
- **volume**: os dados de um contêiner somem quando ele é apagado. Um **volume** nomeado guarda a pasta de dados fora do contêiner. A partir do PostgreSQL 18, a imagem mudou onde guarda os dados, e o volume vai em `/var/lib/postgresql`, e não mais em `/var/lib/postgresql/data`. Tutoriais antigos usam o caminho velho. Com ele, os dados não persistem.
- **porta**: o PostgreSQL escuta na 5432 dentro do contêiner. O compose publica essa porta na máquina só em `127.0.0.1`. Sem isso, o Docker publicaria em todas as interfaces, e outra pessoa na mesma rede Wi-Fi alcançaria o banco.

**Versão: PostgreSQL 18** (`postgres:18-alpine`). O 19 saiu em 19/11/2026, há menos de um mês. O 18 tem suporte até 2030, e é mais provável que a hospedagem da fase 5 já o ofereça. A variante `alpine` é uma imagem menor. O número da versão fica fixo no major. As correções (18.7, 18.8) entram sozinhas.

### Docker Compose

O **Compose** descreve os contêineres de um projeto num arquivo, o `compose.yaml`, em vez de um `docker run` comprido. Os pedaços usados aqui:

```yaml
services:
  postgres:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER:?defina no .env}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?defina no .env}
      POSTGRES_DB: ${POSTGRES_DB:?defina no .env}
    ports:
      - '127.0.0.1:${POSTGRES_PORT:-5432}:5432'
    volumes:
      - postgres-data:/var/lib/postgresql
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"']
      interval: 2s
      timeout: 5s
      retries: 15

volumes:
  postgres-data:
```

- **`${VAR}`**: o Compose lê sozinho o `.env` da mesma pasta e substitui as variáveis. `${VAR:?mensagem}` para tudo com erro se a variável faltar, e `${VAR:-5432}` usa um padrão.
- **`$$`**: escapa o `$`, para a variável ser lida dentro do contêiner, e não substituída pelo Compose.
- **`healthcheck`**: o `pg_isready` pergunta ao PostgreSQL se ele aceita conexões. O contêiner começa "starting" e passa a "healthy" quando o comando dá certo.
- **`docker compose up -d --wait`**: `-d` libera o terminal e `--wait` só devolve quando o serviço está "healthy". Depois de `pnpm db:up`, o banco já aceita conexões.
- **`docker compose down`** para e apaga o contêiner, mas **mantém o volume**. Os dados só somem com `down -v`.

O perfil que sobe front, API e banco juntos, citado na spec, chega com os Dockerfiles do #7.

### Variáveis de ambiente

A configuração que muda de um lugar para outro (endereço do banco, senha, porta) vem de variáveis de ambiente, e não do código. Na sua máquina, elas ficam num arquivo `.env`. No CI e na hospedagem, vêm do próprio ambiente.

**Um arquivo só, na raiz.** O `.env.example` versionado lista todas as variáveis com valores de exemplo, e você copia para `.env`:

```dotenv
# PostgreSQL de desenvolvimento (Docker Compose)
POSTGRES_USER=my_planner
POSTGRES_PASSWORD=troque-esta-senha
POSTGRES_DB=my_planner
POSTGRES_PORT=5432

# API
DATABASE_URL=postgresql://my_planner:troque-esta-senha@localhost:5432/my_planner
PORT=3001

# Front: endereço da API para o repasse. Lido do ambiente do servidor do Next,
# não deste arquivo. O padrão (http://localhost:3001) serve para o desenvolvimento.
# API_URL=http://localhost:3001
```

Três consumidores leem o mesmo `.env`:

| Quem | Como |
|---|---|
| Docker Compose | sozinho, porque o arquivo está ao lado do `compose.yaml` |
| API (NestJS) | `ConfigModule` com `envFilePath: '../../.env'` |
| Prisma CLI | `process.loadEnvFile('../../.env')` no arquivo de configuração |

O `../../` existe porque o pnpm roda os scripts da API dentro de `apps/api`. Um arquivo que não existe é ignorado, e é o que acontece no CI e nos contêineres: lá as variáveis vêm do ambiente.

O `DATABASE_URL` repete usuário, senha e porta. O formato é `postgresql://usuário:senha@host:porta/banco`. O parser de `.env` do Node não monta uma variável a partir de outras, então a repetição é o preço de não ter mais uma ferramenta.

O `API_URL` fica comentado porque o front não lê este arquivo, e carregá-lo no Next traria o `PORT=3001` junto, que o `next dev` usaria como porta dele. A linha está lá para o arquivo de exemplo listar todas as variáveis, como o ticket pede.

O `.gitignore` já ignora `.env*` e libera só `!.env.example`, desde o #2. O repositório é público, e o `.env` real nunca entra nele.

### Validar as variáveis na partida

Sem validação, uma variável que falta só aparece quando o código a usa: a API sobe, parece bem, e quebra na primeira consulta ao banco. Validar na partida faz o erro aparecer na hora, com o nome da variável.

O `@nestjs/config` faz isso. O `ConfigModule.forRoot` lê o `.env`, junta com o ambiente (o ambiente vence), valida e entrega os valores pelo `ConfigService`. Se a validação falhar, a documentação diz que a aplicação não sobe.

A versão 12 aceita direto um esquema **Standard Schema**, uma interface comum que Zod, Valibot e ArkType implementam. Escolha: **Zod**.

```ts
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3001),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env', validationSchema: envSchema });
```

- Sem `.default(...)`, a variável é obrigatória. `DATABASE_URL` é a única nesta fase.
- `z.coerce.number()` transforma o texto `"3001"` em número. Variáveis de ambiente são sempre texto.
- `isGlobal: true` deixa o `ConfigService` disponível em todos os módulos sem importar o `ConfigModule` de novo.

O `main.ts` passa a ler a porta do `ConfigService`, e não mais de `process.env.PORT`.

### Prisma 7

Um **ORM** traduz entre as tabelas do banco e os objetos do código. Com o Prisma, você descreve as tabelas num arquivo `schema.prisma`, e ele gera duas coisas: as **migrações**, arquivos SQL que criam e mudam as tabelas, e o **cliente**, um código TypeScript com um método tipado para cada consulta.

O Prisma 7 mudou bastante em relação ao 6, e a maioria dos tutoriais na internet é do 6. O que muda para você:

| Antes (Prisma 6) | Agora (Prisma 7) |
|---|---|
| gerador `prisma-client-js`, cliente dentro de `node_modules` | gerador `prisma-client`, com `output` obrigatório: o cliente vira código do projeto |
| `url = env("DATABASE_URL")` no `schema.prisma` | `datasource.url` no arquivo de configuração do Prisma |
| o CLI carregava o `.env` sozinho | ninguém carrega: você carrega |
| um motor binário em Rust fazia a conexão | um **adapter** de driver faz a conexão. Para PostgreSQL, o `@prisma/adapter-pg`, que usa o `pg` |
| `migrate dev` rodava o `generate` | `generate` roda à parte |
| tempo-limite de conexão de 5 s | nenhum, a não ser que você configure |

**O arquivo de configuração se chama `prisma7.config.ts`.** É o nome que o `prisma init` da 7.10 cria, e o primeiro que o CLI procura. O `prisma.config.ts` dos tutoriais ainda funciona, como nome antigo. A página de referência do Prisma menciona o novo nome. Conferi também no código do pacote 7.10.1.

```ts
// apps/api/prisma7.config.ts
import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 does not load .env. Locally it lives at the repo root; in CI and
// containers the variables come from the environment.
if (existsSync('../../.env')) process.loadEnvFile('../../.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env['DATABASE_URL'] },
});
```

O `init` gera esse arquivo com `import 'dotenv/config'`. O Node 26 já lê `.env` com `process.loadEnvFile`, então o `dotenv` não entra. O `process.env['DATABASE_URL']`, e não o `env('DATABASE_URL')` do Prisma, deixa o `prisma generate` rodar sem banco configurado, como no `pnpm install` do CI.

```prisma
// apps/api/prisma/schema.prisma
generator client {
  provider     = "prisma-client"
  output       = "../src/generated/prisma"
  moduleFormat = "esm"
}

datasource db {
  provider = "postgresql"
}
```

O cliente gerado vai para `src/generated/prisma`. É código gerado, então fica fora do Git, do lint e do Prettier, e é recriado pelo `prisma generate`. O script `postinstall` da API roda o `generate` a cada `pnpm install`, na sua máquina e no CI. Sem tabela no schema, o cliente sai sem modelos, só com `$queryRaw`, `$connect` e afins.

**O serviço do Prisma no Nest.** Uma classe que estende o cliente gerado e recebe o adapter:

```ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
        // Prisma 7 waits forever for a connection by default; Prisma 6 gave up after 5 s.
        connectionTimeoutMillis: 5_000,
      }),
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

Ele fica num `PrismaModule` que o exporta, e o `HealthModule` importa esse módulo. A fase 4 vai usar o mesmo serviço para a conta.

Um detalhe importante: o serviço **não** chama `$connect()` no `onModuleInit`, como muitos tutoriais fazem. Com o banco fora, o `$connect()` falharia e a API não subiria, e a história 14 pede o contrário: a API sobe e responde `503`. O adapter conecta sozinho na primeira consulta.

`connectionTimeoutMillis: 5_000` devolve o comportamento do Prisma 6: ninguém espera mais de 5 s por uma conexão. Ele vale para todas as consultas da API. O tempo-limite do `/health` é outro, menor, e fica na próxima seção.

**Migrações.** Uma **migração** é um arquivo SQL numerado em `prisma/migrations/`, versionado no Git. O banco guarda quais já rodaram, numa tabela própria do Prisma (`_prisma_migrations`). Os comandos:

| Comando | Quando |
|---|---|
| `prisma migrate dev` | no desenvolvimento: compara o schema com o banco, cria a migração nova e aplica |
| `prisma migrate deploy` | no teste, no CI e em produção: só aplica as migrações que ainda não rodaram, sem criar nada |
| `prisma migrate status` | diz se o banco está em dia com as migrações |
| `prisma generate` | recria o cliente depois de mudar o schema. No Prisma 7, o `migrate dev` não faz mais isso |

Neste ticket não existe migração: o schema não tem tabela. "Fluxo pronto" quer dizer: os comandos funcionam contra o banco do Compose, e o teste da API roda `migrate deploy` no banco do contêiner antes de começar. Hoje esse passo não faz nada. Na fase 4, a primeira migração entra no teste sem mudar o teste.

### A consulta de saúde e o tempo-limite

A consulta mínima é `SELECT 1`: não lê tabela nenhuma e só prova que o banco recebe e responde.

```ts
await this.prisma.$queryRaw`SELECT 1`;
```

O `$queryRaw` é uma template tag: os valores entre `${}` viram parâmetros, e não texto colado no SQL. Isso impede SQL injection. Aqui não há valor nenhum, mas é a forma certa de escrever SQL à mão no Prisma.

**Tempo-limite de 2 segundos.** O banco pode estar fora de dois jeitos:

- **recusando conexão** (contêiner parado): o erro volta em milissegundos.
- **sem responder** (rede travada, banco sobrecarregado): sem um limite, a requisição espera os 5 s da conexão, ou mais, se a conexão abriu e a consulta travou.

O front desiste depois de 5 s ([briefing do #3](3-status-api-ok.md#tempo-esgotado-com-abortsignal)) e mostraria "API inalcançável", que é o diagnóstico errado. O `/health` precisa responder `503` **antes** disso. 2 s é muito mais que um `SELECT 1` leva no banco local e deixa folga para a resposta chegar ao navegador. Quando a fase 5 levar o banco para a hospedagem, esse número é revisto com a medição de lá.

O Prisma não aceita um sinal de cancelamento por consulta. O tempo-limite é uma corrida entre a consulta e um cronômetro, com `Promise.race`:

```ts
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
```

A consulta que perdeu a corrida continua tentando até o limite de 5 s da conexão e então falha sozinha, sem ninguém esperando por ela.

**A resposta `503`.** O controller tenta a consulta e, em qualquer erro, lança uma exceção com o corpo do contrato:

```ts
throw new HttpException(
  { status: 'degraded', database: 'unavailable' },
  HttpStatus.SERVICE_UNAVAILABLE,
  { cause: error },
);
```

A documentação do Nest diz que um objeto passado à exceção vira o corpo JSON inteiro. O `cause` não vai para a resposta: a resposta não deve contar ao mundo por que o banco falhou. O motivo vai para o log, com um `Logger` do Nest no controller (`logger.warn(...)`), que sai em JSON pelo Pino do #3.

A API continua de pé: a exceção vira uma resposta HTTP, como qualquer outra.

### O quarto estado de /status

A `queryFn` do front passa a reconhecer **duas** respostas válidas:

| Resposta | Resultado |
|---|---|
| `200` com `{ status: 'ok', database: 'ok' }` | dado: `'ok'` |
| `503` com `{ status: 'degraded', database: 'unavailable' }` | dado: `'database-unavailable'` |
| qualquer outra coisa | erro → "API inalcançável" |

O `503` no formato do contrato é uma resposta **bem-sucedida** da consulta, e não um erro. É a API dizendo, com todas as letras, que o banco está fora. Por isso ele não passa pela nova tentativa do TanStack Query e aparece na hora. Um `503` fora do formato continua sendo "API inalcançável", como a spec define.

A resposta antiga, `{ status: 'ok' }` sem `database`, deixa de ser aceita.

Textos:

| Estado | Texto |
|---|---|
| carregando | Verificando a API e o banco… |
| tudo ok | API e banco ok |
| banco indisponível | API ok, banco indisponível |
| API inalcançável | API inalcançável |

"API ok, banco indisponível" diz onde está o problema e onde não está. Continua na mesma região `role="status"`, então o leitor de tela anuncia a troca como antes.

### Testcontainers

O **Testcontainers** sobe contêineres de dentro do código de teste e os apaga no fim. Para o PostgreSQL, existe um módulo pronto:

```ts
const container = await new PostgreSqlContainer('postgres:18-alpine').start();
container.getConnectionUri(); // postgresql://test:test@localhost:54321/test
await container.stop();
```

- Cada execução ganha um banco novo, vazio, numa porta livre escolhida na hora. Os testes nunca tocam no banco de desenvolvimento do Compose.
- Um contêiner auxiliar, o **Ryuk**, apaga o que sobrar se o teste morrer no meio. Ele aparece no Docker Desktop enquanto os testes rodam.
- Precisa só do Docker rodando. As máquinas `ubuntu-latest` do GitHub Actions já vêm com Docker, então o CI não precisa de bloco `services`.

**Subir uma vez para todos os testes.** Subir um contêiner leva alguns segundos. O **`globalSetup`** do Vitest roda uma vez antes de todos os arquivos de teste e devolve a função que roda no fim. Ele sobe o contêiner, roda `prisma migrate deploy` nele e passa o endereço aos testes com `provide`. Do lado do teste, `inject('databaseUrl')` lê o valor.

```ts
// test/global-setup.ts
export default async function setup(project: TestProject) {
  const container = await new PostgreSqlContainer('postgres:18-alpine').start();
  const databaseUrl = container.getConnectionUri();
  // run `prisma migrate deploy` with DATABASE_URL=databaseUrl
  project.provide('databaseUrl', databaseUrl);
  return () => container.stop();
}
```

Na primeira vez, o Docker baixa a imagem, e o `globalSetup` pode passar de um minuto. Rode `docker pull postgres:18-alpine` antes, se quiser.

**A API lê a variável quando o módulo é carregado.** O `ConfigModule.forRoot(...)` roda quando o `app.module.ts` é importado. O teste define `DATABASE_URL` com `vi.stubEnv` e **só depois** importa o `AppModule`, com `await import(...)`. O Vitest isola cada arquivo de teste, então cada arquivo carrega a API do zero, com o seu `DATABASE_URL`. Por isso cada cenário do banco fica no seu arquivo.

### "Banco fora" sem desligar o banco

Para o caso do banco fora, o teste aponta a API para um servidor TCP que aceita a conexão e nunca responde:

```ts
const server = net.createServer(() => {}).listen(0); // porta livre qualquer
```

Para o `pg`, ele parece um PostgreSQL travado. É o pior caso: só o tempo-limite tira a API dele. Se o tempo-limite não existisse, o teste ficaria esperando e falharia pelo tempo-limite do próprio Vitest. O teste confere o `503`, o corpo, e que a resposta chegou em menos de 5 s, o limite do front.

O banco recusando conexão (contêiner parado) é o caso fácil, e é conferido à mão com o Compose (ver "Como conferir").

Na limpeza, o teste fecha as conexões presas no servidor falso antes de fechar a API. Sem isso, o `$disconnect()` espera a conexão pendente desistir sozinha, até 5 s.

### Decorators nos testes

O [briefing do #3](3-status-api-ok.md#testes-automatizados) deixou um ponto em aberto: o Vite pode não gerar os metadados de tipo que o Nest usa para injetar dependências pelo construtor. Agora o `HealthController` recebe o `PrismaService`, e o `PrismaService` recebe o `ConfigService`. Se o primeiro teste falhar com uma dependência `undefined`, a correção é a da [receita de SWC do Nest](https://docs.nestjs.com/recipes/swc#vitest): `unplugin-swc` e `@swc/core` no `vitest.config.ts` da API. Se o `pnpm install` pedir decisão sobre o script de instalação do `@swc/core`, ele baixa o binário nativo que o plugin usa e precisa ser liberado.

### Scripts de instalação do Prisma

O `pnpm install` vai parar em dois pacotes ([briefing do #2](2-monorepo-ci.md#scripts-de-instalação-das-dependências)). Conferi o que cada um faz no pacote publicado:

- **`@prisma/engines`** (`postinstall`): baixa o **Schema Engine**, o binário que o `migrate` usa para comparar o schema com o banco. Precisa: `true`.
- **`prisma`** (`preinstall`): só confere se a versão do Node é aceita. O `devEngines` já fixa o Node: `false`.

## Alternativas descartadas

- **Serviço `postgres` do GitHub Actions** (bloco `services` no `ci.yml`): o banco existiria só no CI, e na sua máquina os testes dependeriam de você subir o Compose antes. Com o Testcontainers, o mesmo `pnpm test` funciona nos dois lugares.
- **Rodar os testes contra o banco do Compose**: a partir da fase 4, os testes apagariam e criariam dados no banco em que você está trabalhando.
- **Parar o contêiner no meio do teste para simular o banco fora**: é lento, deixa os testes dependentes da ordem e cobre só o caso fácil, a conexão recusada.
- **`$connect()` no `onModuleInit`**: com o banco fora, a API não subiria, o contrário da história 14.
- **`query_timeout` de 2 s no pool do `pg`**: o limite valeria para todas as consultas da API, inclusive as das próximas fases, e não só para o `/health`.
- **`statement_timeout` do PostgreSQL**: é aplicado pelo próprio banco, então não ajuda quando o banco não responde.
- **`@nestjs/terminus`**, que tem um indicador pronto para o Prisma: o formato da resposta continua diferente do da spec, como no #3.
- **`dotenv`**, que o `prisma init` sugere: o Node 26 já tem `process.loadEnvFile`, e o `@nestjs/config` já lê o `.env` da API.
- **`class-validator` e `class-transformer` para as variáveis**, como no exemplo da documentação do Nest: duas bibliotecas e uma classe com decorators para três variáveis. O esquema Zod é uma linha por variável e é aceito direto pelo `validationSchema`.
- **Um `.env` por app**: três arquivos de exemplo para copiar, e a senha do banco repetida em dois deles.
- **PostgreSQL 19**: saiu há menos de um mês, e a hospedagem da fase 5 pode ainda não oferecê-lo.
- **Prisma 8**: ainda é candidata (`8.0.0-rc.45`), e o projeto fixa a 7.10.1. Atenção: o `npm view prisma version` mostra a rc, porque a tag `latest` do npm aponta para ela. Instale sempre com `@7.10.1`.
- **Uma migração vazia só para "inaugurar" a pasta de migrações**: seria um arquivo sem SQL no histórico. O teste já roda o `migrate deploy`, e a primeira migração de verdade chega na fase 4.
- **Publicar a porta do banco em todas as interfaces** (`5432:5432`): expõe o banco para a rede local.

## Versões

| Pacote | App | Versão | Observação |
|---|---|---|---|
| `prisma` | api, dev | 7.10.1 | Fixada pelo projeto. Use `-E` e a versão explícita. |
| `@prisma/client` | api | 7.10.1 | Sempre a mesma do `prisma`. |
| `@prisma/adapter-pg` | api | 7.10.1 | Traz o `pg` como dependência própria. |
| `@nestjs/config` | api | 12.1.1 | Aceita Standard Schema. |
| `zod` | api | 4.6.7 | |
| `@testcontainers/postgresql` | api, dev | 12.2.3 | Traz o `testcontainers` junto. |
| imagem `postgres` | Compose e teste | `18-alpine` | Major fixo, correções automáticas. |

Todas foram publicadas há mais de 24 horas. O `prisma`, o `@prisma/client` e o `@prisma/adapter-pg` sempre andam juntos e podem ir para o catálogo do `pnpm-workspace.yaml`, como o `next`.

## Passo a passo

1. **Branch**: já existe, `feat/4-database-health`.
2. **Ambiente**:
   - `.env.example` na raiz, como em Conceitos. Copie para `.env` e troque a senha.
   - `compose.yaml` na raiz, como em Conceitos.
   - scripts da raiz: `"db:up": "docker compose up -d --wait"` e `"db:down": "docker compose down"`
   - `pnpm db:up` e confira no Docker Desktop o contêiner "healthy"
3. **Prisma**:
   - `pnpm --filter @my-planner/api add -E @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1` e `add -DE prisma@7.10.1`
   - decida os dois scripts de instalação em `allowBuilds`, com o motivo no YAML
   - dentro de `apps/api`, `pnpm exec prisma init --datasource-provider postgresql --output ../src/generated/prisma`. Antes, confira as flags com `--help`. Depois, ajuste o `prisma7.config.ts` e o `schema.prisma` como em Conceitos, apague o `.env` e o `.gitignore` que o `init` criar dentro de `apps/api`, e ignore `apps/api/src/generated/` no `.gitignore` da raiz e no `globalIgnores` do ESLint
   - scripts da API: `"postinstall": "prisma generate"`, `"db:migrate": "prisma migrate dev"`, `"db:status": "prisma migrate status"`, `"db:deploy": "prisma migrate deploy"`
   - rode `pnpm install` e confira que `src/generated/prisma` apareceu
   - se o `typecheck` reclamar das importações do cliente gerado, acrescente `importFileExtension = "js"` ao gerador. A documentação não diz o que ele infere com `module: nodenext`.
4. **Configuração**:
   - `pnpm --filter @my-planner/api add -E @nestjs/config zod`
   - `src/config/env.ts` com o esquema, e `ConfigModule.forRoot` no `AppModule`, como em Conceitos
   - `main.ts` lê a porta do `ConfigService`
   - tire o `DATABASE_URL` do `.env` e rode `pnpm --filter @my-planner/api dev`: a API não sobe, e o erro cita a variável. Devolva a linha.
5. **Serviço do Prisma**: `src/prisma/prisma.service.ts` e `prisma.module.ts`, como em Conceitos.
6. **Teste da API, primeiro**:
   - `pnpm --filter @my-planner/api add -DE @testcontainers/postgresql`
   - `test/global-setup.ts`, como em Conceitos, rodando `prisma migrate deploy` com `execFile` e o `DATABASE_URL` do contêiner. Registre em `vitest.config.ts` (`globalSetup`) e declare o tipo de `databaseUrl` no `ProvidedContext` do Vitest.
   - `test/health.e2e-spec.ts`: `vi.stubEnv('DATABASE_URL', inject('databaseUrl'))`, `await import('../src/app.module.js')`, e espera `200` com `{ status: 'ok', database: 'ok' }`
   - `test/health-database-down.e2e-spec.ts`: o servidor TCP mudo, `DATABASE_URL` apontando para ele, e espera `503` com `{ status: 'degraded', database: 'unavailable' }` em menos de 5 s
   - rode e veja os dois falharem. O primeiro falha pelo corpo, sem `database`. O segundo, porque a API ainda não fala com o banco e responde `200`.
7. **`/health` com o banco**: o `HealthModule` importa o `PrismaModule`, e o controller recebe o `PrismaService`, roda o `SELECT 1` com `withTimeout` de 2 s e responde como em Conceitos. Os dois testes ficam verdes. Se a injeção falhar no teste, veja "Decorators nos testes".
8. **Front, teste primeiro**, em `status-page.test.tsx`:
   - o caso "tudo ok" passa a responder `{ status: 'ok', database: 'ok' }` e espera "API e banco ok"
   - novo caso: `503` com `{ status: 'degraded', database: 'unavailable' }` → "API ok, banco indisponível"
   - novos casos de "API inalcançável": `503` fora do formato, e `200` com `{ status: 'ok' }` sem `database`
   - o caso "carregando" espera o novo texto
9. **Front, código**:
   - `health-query.ts`: a conferência do formato vira duas, uma para cada resposta válida, e a `queryFn` devolve `'ok'` ou `'database-unavailable'`
   - `status-screen.tsx`: o estado `'database-unavailable'` e os textos novos
   - `status-page.tsx`: traduz o dado para o estado
10. **CI**: nada a acrescentar no `ci.yml`. Confira no log do PR que o passo `pnpm test` subiu o contêiner e rodou os testes da API.
11. **README**: os pré-requisitos ganham o Docker, e os primeiros passos ganham `cp .env.example .env` e `pnpm db:up`, nas duas línguas.
12. **Conferência manual** (ver "Como conferir").
13. **PR** apontando para o #4, com o CI verde.

## Ajustes feitos na implementação

O que mudou em relação ao plano acima, e por quê:

- **Sem `unplugin-swc`.** O Vite 8 gerou os metadados dos decorators, e a injeção do `PrismaService` e do `ConfigService` funcionou nos testes sem plugin.
- **Sem `importFileExtension`.** O cliente gerado já importa com `.js`, e o `typecheck` passou com `module: nodenext`.
- **`prisma init --no-skills`.** O `init` da 7.10 instala, por padrão, arquivos de instruções para agentes. As instruções do projeto ficam no `CLAUDE.md`, como no #2.
- **Scripts de instalação do Testcontainers.** Além dos dois do Prisma, o `pnpm install` parou em `ssh2`, `cpu-features` e `protobufjs`. Os dois primeiros compilam binários nativos para falar com o Docker por SSH, que os testes não usam, e o `ssh2` funciona sem eles. O terceiro só emite um aviso de versão. Os três ficaram bloqueados, com o motivo no YAML.
- **O `globalSetup` chama o CLI do Prisma pelo Node**, e não pelo `pnpm exec`. No Windows, o `pnpm` só roda com `shell: true`, que o Node 26 marca como obsoleto (`DEP0190`). Com `process.execPath` e o caminho do CLI, o comando é o mesmo em qualquer sistema.
- **`prisma7.config.ts` no `include` do `tsconfig.json` da API**, como o `vitest.config.ts`, para o ESLint com tipos enxergar o arquivo. O build usa o `tsconfig.build.json`, que continua só com `src`.
- **O primeiro `db:status` falha.** Num banco que nunca passou por `migrate`, o `prisma migrate status` sai com erro e sugere um "baseline". Depois do primeiro `db:migrate` ("Already in sync"), ele diz "No migration found" e passa.
- **Porta do banco na máquina da autora.** Outro projeto já usa a 5432, então o `.env` local usa `POSTGRES_PORT=5433` e a mesma porta no `DATABASE_URL`. O `.env.example` continua com 5432, e o README explica a troca.
- **A conexão recusada também tem teste.** O plano deixava esse caso para a conferência manual. Na revisão, ele entrou no mesmo arquivo do banco mudo, apontando a API para uma porta livre. Cada caso faz duas requisições, para provar que a API continua atendendo depois do `503`. Um auxiliar, `test/create-app.ts`, monta a API para os três casos. O `vi.resetModules()` carrega o `AppModule` de novo a cada chamada, então dois cenários cabem no mesmo arquivo.
- **`NODE_ENV` no `.env.example`**, comentado. Quem define a variável são as ferramentas: o Vitest usa `test`, e o padrão é `development`.
- **Linha de log do `503`.** Além do aviso do `HealthController` com o motivo, o `pino-http` grava na linha da requisição um `err` genérico ("failed with status code 503"). É o comportamento padrão dele para respostas 5xx e ficou como está.

## Como conferir

- `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm build` passam na raiz.
- `git status` não mostra `.env` nem `src/generated/`.
- **Clone limpo**: num clone novo, `cp .env.example .env`, `pnpm install`, `pnpm db:up` e `pnpm dev` levam `/status` a "API e banco ok", sem nenhum outro passo.
- **Variável faltando**: sem `DATABASE_URL` no `.env`, a API não sobe e diz qual variável falta.
- **Migrações**: `pnpm --filter @my-planner/api db:status` conecta ao banco do Compose e diz que não há migração. `pnpm --filter @my-planner/api db:migrate` diz que o schema já está em dia e não cria arquivo nenhum.
- **Banco fora**: com `pnpm dev` rodando, `docker compose stop postgres` e recarregue `/status`: "API ok, banco indisponível", quase na hora. `http://localhost:3000/api/health` mostra o `503`, e o terminal da API mostra o aviso com o motivo. `pnpm db:up` e, ao voltar à aba, "API e banco ok".
- **Banco lento**: com `pnpm dev` rodando, pare o Compose e suba um servidor mudo na porta do banco:

  ```powershell
  node -e "require('net').createServer(() => {}).listen(5432)"
  ```

  `/status` mostra "API ok, banco indisponível" em cerca de 2 segundos, e não "API inalcançável". Pare o servidor e suba o Compose de novo.
- **Dados persistem**: `pnpm db:down` e `pnpm db:up`. O banco volta com os mesmos dados. Hoje só existe o banco vazio, então confira pelo volume `postgres-data` no Docker Desktop, que não some no `down`.
- **Prova de que os testes pegam erro**: troque o tempo-limite de 2 s por 10 s. O teste do banco fora falha, porque passa dos 5 s. Desfaça.

## Documentação consultada

- PostgreSQL: [imagem oficial no Docker Hub](https://hub.docker.com/_/postgres), [versões e suporte](https://www.postgresql.org/support/versioning/)
- Docker Compose: [serviços e healthcheck](https://docs.docker.com/reference/compose-file/services/), [interpolação de variáveis](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/), [precedência das variáveis](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/), [`docker compose up`](https://docs.docker.com/reference/cli/docker/compose/up/), [volumes](https://docs.docker.com/reference/compose-file/volumes/), [perfis](https://docs.docker.com/compose/how-tos/profiles/)
- Prisma: [atualização para o Prisma 7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7), [referência do CLI](https://www.prisma.io/docs/orm/reference/prisma-cli-reference), [referência do arquivo de configuração](https://www.prisma.io/docs/orm/reference/prisma-config-reference), [geradores](https://www.prisma.io/docs/orm/prisma-schema/overview/generators), [pool de conexões](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool), [referência de erros](https://www.prisma.io/docs/orm/reference/error-reference)
- node-postgres: [Pool](https://node-postgres.com/apis/pool), [Client](https://node-postgres.com/apis/client)
- NestJS: [configuração](https://docs.nestjs.com/techniques/configuration), [eventos do ciclo de vida](https://docs.nestjs.com/fundamentals/lifecycle-events), [exceções](https://docs.nestjs.com/exception-filters), [SWC e Vitest](https://docs.nestjs.com/recipes/swc)
- Node.js: [`--env-file`](https://nodejs.org/api/cli.html#--env-filefile), [`process.loadEnvFile`](https://nodejs.org/api/process.html#processloadenvfilepath)
- Testcontainers: [Node.js](https://node.testcontainers.org/), [módulo PostgreSQL](https://node.testcontainers.org/modules/postgresql/), [configuração e Ryuk](https://node.testcontainers.org/configuration/)
- Vitest: [`globalSetup`, `provide` e `inject`](https://vitest.dev/config/globalsetup), [`testTimeout`](https://vitest.dev/config/testtimeout), [`hookTimeout`](https://vitest.dev/config/hooktimeout)
- GitHub Actions: [contêineres de serviço com PostgreSQL](https://docs.github.com/en/actions/use-cases-and-examples/using-containerized-services/creating-postgresql-service-containers), [software das máquinas do GitHub](https://github.com/actions/runner-images)
- Zod: [Standard Schema e `z.url`](https://zod.dev/api)

## Quem implementa

O agente, por escolha da autora em 17/12/2026.
