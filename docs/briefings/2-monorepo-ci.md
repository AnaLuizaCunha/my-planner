# Briefing · #2 Monorepo com CI verde

Ticket: [#2](https://github.com/AnaLuizaCunha/my-planner/issues/2) · Spec: [0001 · Fundação](../specs/0001-fundacao.md), histórias 2, 3, 26, 27, 30 e 31 (só a parte de instalar, desenvolver, lint, tipos e build).

Versões conferidas no npm e nas páginas oficiais em 08/12/2026.

## O que será feito e por quê

Hoje o repositório só tem documentos. Este ticket monta o esqueleto onde todo o resto vai morar:

- um monorepo pnpm com `apps/web` (Next.js) e `apps/api` (NestJS), cada um com sua resposta mínima: a página inicial do Next e o `GET /` do Nest
- as versões de Node.js, pnpm e de cada ferramenta fixadas no próprio repositório
- TypeScript estrito nos dois apps, com uma configuração base compartilhada
- um linter e um formatador para o monorepo inteiro
- comandos na raiz: `pnpm install`, `pnpm dev`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm build`
- um workflow do GitHub Actions que roda tudo isso em todo PR e em todo push na `main`
- README em português e em inglês

Banco, variáveis de ambiente, `/health`, contrato, testes, Storybook, Docker e o teste de fumaça ficam para os próximos tickets. O CI nasce pequeno e cada ticket seguinte acrescenta a sua etapa.

O motivo de começar por aqui: depois deste PR, nenhum outro entra na `main` sem passar por lint, tipos e build. O CI vem antes do código, enquanto ainda é barato deixá-lo verde.

## Conceitos

### Monorepo e workspaces do pnpm

Um monorepo é um repositório com vários pacotes. No pnpm, o arquivo `pnpm-workspace.yaml` na raiz diz onde estão esses pacotes:

```yaml
packages:
  - apps/*
```

Cada app tem o seu `package.json`, com as suas dependências, mas existe **um só** `node_modules` gerenciado e **um só** `pnpm-lock.yaml`, na raiz. O lockfile guarda a versão exata de cada pacote instalado, inclusive das dependências das dependências. É ele que faz a sua máquina e o CI instalarem exatamente a mesma coisa.

Alguns comandos que você vai usar:

- `pnpm --filter @my-planner/web add <pacote>` instala em um app só
- `pnpm -r run build` roda o script `build` em todos os pacotes (`-r` = recursivo)
- `pnpm --parallel -r run dev` roda `dev` em todos ao mesmo tempo, sem esperar um terminar. É o que deixa `pnpm dev` subir front e API juntos

O pnpm guarda cada versão de pacote uma vez só no disco e liga os `node_modules` a essa cópia. Ele também é estrito: um app só enxerga o que declarou no próprio `package.json`. Se o código importa algo que não declarou, quebra na hora, e não só em produção.

### Catálogo do pnpm

Os dois apps usam TypeScript e `@types/node`, e as versões precisam ser iguais. Em vez de repetir o número em dois `package.json`, o `pnpm-workspace.yaml` ganha um **catálogo**:

```yaml
catalog:
  typescript: 6.0.3
  '@types/node': 26.6.11
```

E cada app escreve `"typescript": "catalog:"`. Para subir de versão, muda-se uma linha só.

### Fixar Node.js e pnpm no repositório

O pnpm 12 cuida das duas versões a partir do `package.json` da raiz:

```json
{
  "packageManager": "pnpm@12.26.0",
  "devEngines": {
    "runtime": { "name": "node", "version": "26.14.0", "onFail": "download" }
  }
}
```

- `packageManager`: se você rodar outra versão do pnpm (a sua máquina tem a 11.17), ele baixa e usa a 12.26.0 sozinho. O comportamento padrão é esse (`pmOnFail: download`).
- `devEngines.runtime`: o pnpm baixa o Node 26.14.0, grava a versão e o checksum no lockfile, e os scripts do projeto rodam com ele, mesmo que a máquina tenha o Node 24. Um `node` digitado direto no terminal só segue esse pino se os atalhos globais do pnpm estiverem instalados. Sem eles, `pnpm exec node -v` mostra a versão que os scripts usam.

Não precisa de nvm nem de Corepack. O CI lê os mesmos dois campos, e os Dockerfiles de um ticket futuro vão usar a mesma versão.

### Por que essas versões

| Ferramenta | Versão | Motivo |
|---|---|---|
| Node.js | 26.14.0 | A linha 26 virou LTS ativo em 28/10/2026, entra em manutenção em 20/10/2027 e tem suporte até 30/04/2029. A 24 já está em manutenção desde 20/10/2026. |
| pnpm | 12.26.0 | Última estável. A 13 ainda está por vir. |
| TypeScript | 6.0.3 | Ver o quadro abaixo. |
| Next.js | 16.5.1 | Última estável, com App Router. |
| React e React DOM | 19.3.1 | Últimas estáveis, aceitas pelo Next 16.5. |
| NestJS (`@nestjs/core`, `common`, `platform-express`) | 12.6.3 | Última estável. |
| Nest CLI | 12.0.15 | Última estável. |
| ESLint | 10.16.0 | Última estável. Pede Node 20.19+, 22.13+ ou 24+. |
| typescript-eslint | 8.75.0 | Última estável. |
| eslint-config-next | 16.5.1 | Sempre a mesma versão do Next. |
| Prettier | 3.10.2 | Última estável. |
| eslint-config-prettier | 10.1.9 | Desliga as regras do ESLint que brigariam com o Prettier. A 10.2.0 saiu no mesmo dia da implementação e ainda não tinha 24 horas. |
| `@types/node` | 26.6.11 | Tipos da linha 26 do Node. |
| `@eslint/js` | 10.0.1 | Regras recomendadas do JavaScript para o ESLint 10. |
| `@types/react` e `@types/react-dom` | 19.3.3 e 19.3.0 | Tipos do React 19.3. |
| `@nestjs/schematics` | 12.0.17 | Geradores do Nest CLI, na linha 12. |
| `@types/express` | 5.0.6 | Tipos do Express 5, usado pelo `@nestjs/platform-express`. |
| `reflect-metadata` e `rxjs` | 0.2.2 e 7.8.2 | Dependências que o NestJS exige. |

Todas entram com versão exata, sem `^`: use `pnpm add -E`. Quem atualiza é você, de propósito, e não o `pnpm install` de um dia qualquer.

Antes de instalar, confira de novo com `npm view <pacote> version`. Se uma versão nova tiver saído, ela só entra depois de um dia. O pnpm recusa versões publicadas há menos de 24 horas (`minimumReleaseAge`, padrão de 1440 minutos), porque pacotes maliciosos costumam ser descobertos e removidos nesse tempo.

**TypeScript 7 com NestJS: decidido que não, por enquanto.** A [`docs/projeto.md`](../projeto.md#decisões-em-aberto) deixou essa dúvida para este briefing. O TypeScript 7 já é estável, mas:

- o anúncio do 7.0 diz que ele **ainda não traz a API de compilador**, aquela que outras ferramentas chamam por dentro. Uma API nova é esperada para a 7.1.
- o `typescript-eslint` 8.75 e o `eslint-config-next` 16.5 aceitam TypeScript `>=4.8.4 <6.1.0`.
- o Nest CLI 12 depende de `typescript ~6.0.2`, e o `@nestjs/schematics` pede TypeScript 6.

Então o monorepo inteiro fica no **TypeScript 6.0.3**. Quando o typescript-eslint aceitar o 7, vale um ticket só para essa troca.

Os padrões que mudaram no TypeScript 6 aparecem nos `tsconfig` gerados:

- `strict` já vem `true`
- `types` vem vazio, então a API precisa de `"types": ["node"]`
- `baseUrl` e `moduleResolution: "node"` dão erro

Se algum tutorial antigo mandar usar um desses, ele está desatualizado.

### TypeScript estrito e o `tsconfig` base

`strict: true` liga várias checagens de uma vez, como `strictNullChecks`, que obriga a tratar `null` e `undefined`, e `noImplicitAny`. Por cima dele, o `tsconfig.base.json` da raiz liga mais três:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true
  }
}
```

- `noUncheckedIndexedAccess`: `lista[0]` passa a ser `T | undefined`, porque a lista pode estar vazia
- `noImplicitOverride`: quem sobrescreve um método da classe-mãe escreve `override`
- `noFallthroughCasesInSwitch`: um `case` não "cai" no seguinte por esquecimento de `break`

Cada app estende a base (`"extends": "../../tsconfig.base.json"`) e soma o que é só dele:

- **web**: o que o `create-next-app` gera (`jsx`, `moduleResolution: "bundler"`, o plugin `next`)
- **api**: `experimentalDecorators` e `emitDecoratorMetadata`, que o NestJS exige para a injeção de dependência, mais `"types": ["node"]`

O script `typecheck` de cada app roda `tsc --noEmit`: só checa os tipos, sem gerar arquivos. No web, antes dele vem `next typegen`, que gera os tipos das rotas.

### NestJS em um parágrafo

NestJS é um framework para APIs em Node.js, organizado em **módulos**. Cada módulo agrupa **controllers**, que recebem as requisições HTTP, e **providers** (serviços), que guardam a lógica. O Nest cria e entrega as dependências de cada classe: é a **injeção de dependência**, e por isso os decorators (`@Module`, `@Controller`, `@Get`, `@Injectable`) e o `emitDecoratorMetadata`. Neste ticket você só vai ler o que o `nest new` gera: `main.ts` sobe o servidor, e `AppModule`, `AppController` e `AppService` respondem "Hello World!" em `GET /`. A API de verdade começa no próximo ticket, com o `/health`.

O Nest 12 publica os pacotes em ESM, mas ainda aceita projetos CommonJS. Para a API, escolha **ESM**. Os projetos ESM gerados pelo Nest 12 já vêm com Vitest, o mesmo executor de testes do front, enquanto os CommonJS continuam no Jest. Assim o monorepo tem um executor de testes só.

### Linter e formatador

O **linter** procura erros e más práticas no código: uma promessa sem `await`, um hook do React fora de ordem, uma imagem sem `alt`. O **formatador** só cuida da aparência: aspas, ponto e vírgula, quebras de linha. Cada um faz uma coisa, e o `eslint-config-prettier` desliga as regras de aparência do ESLint para os dois não brigarem.

Escolha: **ESLint + Prettier**, com um `eslint.config.mjs` e um `.prettierrc` na raiz. O ESLint 10 só aceita o formato "flat config", um array de objetos de configuração:

- regras recomendadas do JavaScript (`@eslint/js`) e do TypeScript (`typescript-eslint`), com checagem de tipos, para todos os arquivos
- `eslint-config-next/core-web-vitals` e `eslint-config-next/typescript` só para `apps/web/**`. Elas incluem as regras de acessibilidade do `jsx-a11y`, que ajudam na meta da WCAG 2.2 AA.
- `eslint-config-prettier/flat` por último

O Next 16 removeu o `next lint`. Agora quem roda é o próprio ESLint (`eslint .`), o que combina com um comando só na raiz.

### GitHub Actions

O CI roda numa máquina limpa do GitHub a cada evento que você escolher. A estrutura de um arquivo em `.github/workflows/ci.yml`:

- **`on`**: os eventos, aqui `pull_request` e `push` na `main`
- **`jobs`**: trabalhos independentes, cada um em uma máquina (`runs-on: ubuntu-latest`)
- **`steps`**: os passos de cada job, em ordem. Um passo usa uma action pronta (`uses:`) ou roda um comando (`run:`). Se um passo falha, o job para e o PR fica vermelho.

Três ideias de segurança e custo que entram desde já:

- **`permissions: contents: read`**: o token do workflow só lê o repositório. Por padrão ele pode mais do que precisa.
- **`concurrency`** com `cancel-in-progress`: se você der dois pushes seguidos no mesmo PR, o primeiro CI é cancelado em vez de rodar à toa.
- **cache**: o `pnpm/setup` guarda o store do pnpm entre execuções e o próximo `install` fica mais rápido.

Em repositório público, o GitHub Actions não cobra nas máquinas padrão, então o custo continua zero.

O `pnpm/setup@v3` instala o pnpm 12 e o Node 26 em um passo só, lendo os mesmos `packageManager` e `devEngines.runtime`, e já roda o `pnpm install`. No CI, o pnpm usa o lockfile congelado: se o `package.json` e o `pnpm-lock.yaml` discordarem, a instalação falha, em vez de atualizar o lockfile em silêncio.

### Scripts de instalação das dependências

Alguns pacotes rodam um script ao serem instalados (`postinstall`), e um pacote malicioso pode usar isso para executar código na sua máquina. No pnpm 12, `strictDepBuilds` vem ligado: se alguma dependência quiser rodar um script que ninguém revisou, o `pnpm install` **falha** e lista quais são. Você decide uma por uma em `allowBuilds`, no `pnpm-workspace.yaml` (`true` libera, `false` bloqueia), ou com `pnpm approve-builds`. Regra prática: libere só o que o app precisa para funcionar, como binários nativos, e bloqueie o resto, como scripts de propaganda ou telemetria.

## Alternativas descartadas

- **TypeScript 7**: ainda sem a API de compilador, e o typescript-eslint, o eslint-config-next e o Nest CLI estão no 6.0. Rodar o 6 e o 7 lado a lado, como o anúncio sugere, deixaria dois compiladores para entender no primeiro ticket.
- **Biome** (linter e formatador em uma ferramenta só): é mais rápido e tem menos configuração, mas não tem a configuração oficial do Next nem o mesmo alcance de regras com tipos do typescript-eslint, e aparece bem menos nas vagas.
- **oxlint**, o linter que o Nest 12 passou a gerar: o front ficaria em outro linter, e o ticket pede um só. A configuração gerada pelo `nest new` é trocada pela da raiz.
- **Turborepo** ou **Nx**: orquestram tarefas e guardam cache de build, o que faz diferença com muitos pacotes. Com dois apps, o `pnpm -r` e o `--parallel` bastam. Pela regra de desempate, vence o mais simples.
- **`concurrently`** para o `pnpm dev`: o `--parallel` do pnpm já faz isso, sem mais uma dependência.
- **nvm** ou **Corepack**: o pnpm 12 já fixa o Node e a si mesmo pelo `package.json`. Um arquivo `.nvmrc` seria uma segunda fonte da mesma versão.
- **Jobs separados no CI** (um para lint, outro para build): cada job instala tudo de novo. Com quatro passos rápidos, um job só sai mais barato e mais simples. Dá para separar quando os testes com PostgreSQL chegarem.
- **`actions/setup-node` + `pnpm/action-setup`**: funciona, mas são duas actions onde o `pnpm/setup` faz o mesmo com uma.

## Passo a passo

1. **Branch**: já existe, `feat/2-monorepo-ci`.
2. **Raiz**: crie o `package.json` da raiz com `"private": true`, `packageManager` e `devEngines.runtime` (ver Conceitos). Crie o `pnpm-workspace.yaml` com `packages: [apps/*]` e o catálogo. Rode `pnpm -v` dentro da pasta: deve mostrar 12.26.0. Rode `pnpm exec node -v` depois do primeiro `pnpm install`: deve mostrar v26.14.0.
3. **`.gitignore`**: some `node_modules/`, `.next/`, `dist/`, `coverage/`, `*.tsbuildinfo` e `.env*`, com exceção de `!.env.example`, já pensando no ticket de ambiente.
4. **Web**: gere com `pnpm create next-app@16.5.1 apps/web`. Respostas: TypeScript sim, ESLint sim, Tailwind não (chega com o design system), pasta `src/` sim, App Router sim, alias `@/*`. Antes, confira as flags com `--help`. Depois:
   - apague o lockfile e a pasta `.git` que o gerador possa ter criado dentro de `apps/web`
   - mude o `name` para `@my-planner/web`
   - troque as versões para exatas
   - use `catalog:` no `typescript` e no `@types/node`
   - faça o `tsconfig.json` estender a base
5. **API**: gere com `pnpm dlx @nestjs/cli@12.0.15 new api --directory apps/api --package-manager pnpm --skip-git`. Antes, confira em `nest new --help` como escolher ESM. Depois:
   - apague o lockfile e o `.git` aninhados, se houver
   - apague a configuração de lint e de formatação do app (oxlint, Prettier)
   - mude o `name` para `@my-planner/api`
   - renomeie o script `start:dev` para `dev`
   - estenda o `tsconfig` base, mantendo os decorators e `"types": ["node"]`
   - em `main.ts`, troque a porta padrão para 3001 (`process.env.PORT ?? 3001`). O Next já usa a 3000.
6. **Scripts em cada app**: `dev`, `build` e `typecheck`. No web, `typecheck` é `next typegen && tsc --noEmit`; na API, `tsc --noEmit`.
7. **`tsconfig.base.json`** na raiz, com as opções de Conceitos.
8. **ESLint e Prettier na raiz**: `pnpm add -Dw -E eslint @eslint/js typescript-eslint eslint-config-next eslint-config-prettier prettier`. O `-w` instala na raiz do workspace. Escreva o `eslint.config.mjs`, com as regras do Next restritas a `apps/web/**` e `settings.next.rootDir` apontando para `apps/web`, o `.prettierrc` e o `.prettierignore` (lockfile, `.next`, `dist`). Rode `pnpm format` uma vez para padronizar tudo.
9. **Scripts da raiz**:
   - `dev`: `pnpm --parallel -r run dev`
   - `lint`: `eslint . --max-warnings 0`
   - `format`: `prettier --write .`
   - `format:check`: `prettier --check .`
   - `typecheck`: `pnpm -r run typecheck`
   - `build`: `pnpm -r run build`
10. **Scripts de instalação**: rode `pnpm install`. Se falhar com a lista de builds não revisados, decida cada um em `allowBuilds` e anote o motivo em um comentário no YAML.
11. **CI**: crie `.github/workflows/ci.yml` com:
    - `on: pull_request` e `push` em `main`
    - `permissions: contents: read`
    - `concurrency` por branch, com `cancel-in-progress: true`
    - um job `ubuntu-latest` com os passos `actions/checkout@v7`, `pnpm/setup@v3` (com `cache: true`), `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm build`
12. **README**: `README.md` em inglês, para a vitrine internacional, e `README.pt-BR.md` em português, com um link para o outro no topo de cada um. Conteúdo: o que é o projeto, a stack, os pré-requisitos (só o pnpm, que traz o Node), os comandos da raiz e os links para `docs/projeto.md` e a spec.
13. **`docs/projeto.md`**: tire de "Decisões em aberto" a linha das versões e do TypeScript 7, que este briefing resolve, e registre lá a versão do TypeScript em uma frase, como já está feito para o Prisma.
14. **PR**: abra o PR apontando para o #2 e espere o CI verde.

## Ajustes feitos na implementação

O que mudou em relação ao plano acima, e por quê:

- **`--max-warnings 0` no lint.** Várias regras do Next, como a variável sem uso, são avisos e não erros. Sem essa opção, o CI passaria com avisos.
- **O Prettier não formata Markdown.** No primeiro `pnpm format`, ele alinhou as tabelas dos documentos com espaços e mudou centenas de linhas. Os documentos ficam como a autora escreve, e o `.prettierignore` tem `*.md`.
- **`.gitattributes` com `eol=lf`.** No Windows, o Git pode trocar as quebras de linha por CRLF no checkout, e o `prettier --check` falharia na sua máquina e passaria no CI.
- **Sem `AGENTS.md` nos apps.** O `nest new` e o `next dev` criam esse arquivo com instruções para agentes. As instruções do projeto ficam no `CLAUDE.md` da raiz, então o da API foi apagado e o `next.config.ts` desliga a geração (`agentRules: false` e `experimental.agentUpgrade: false`).
- **API sem testes gerados nem `@nestjs/mau`.** O `nest new` rodou com `--type esm --skip-tests`, porque os testes da API chegam com o banco, no próximo ticket. O pacote `@nestjs/mau` e o script `deploy` serviam para a hospedagem paga do Nest e saíram.
- **`allowBuilds`.** O `create-next-app` já propôs bloquear os scripts de instalação do `sharp` e do `unrs-resolver`, e a proposta foi mantida, com o motivo de cada um no YAML.
- **`strictPropertyInitialization` continua ligado na API.** O `nest new` desliga essa checagem, que obriga toda propriedade de classe a receber valor no construtor. Ela foi religada para a API ficar tão estrita quanto o front. Se uma classe precisar de propriedade preenchida depois, como um DTO, a solução vai no próprio código, com `!` ou um valor inicial.
- **`next` e `eslint-config-next` no catálogo.** Os dois sempre andam juntos, então a versão fica em uma linha só do `pnpm-workspace.yaml`.
- **O CI da `main` não é cancelado.** O `cancel-in-progress` vale só para PRs. Na `main`, cada merge guarda o seu resultado.
- **Título e idioma da página.** O `layout.tsx` gerado dizia `Create Next App` e `lang="en"`. Agora diz `My Planner` e `lang="pt-BR"`, porque a interface é em português.
- **Aviso de peer do ESLint 10.** O `eslint-plugin-react`, o `eslint-plugin-import` e o `eslint-plugin-jsx-a11y`, que vêm com o `eslint-config-next`, ainda declaram suporte só até o ESLint 9. O `pnpm install` avisa, mas as regras rodam: um teste com `<img>` sem `alt` e uma promessa sem `await` gerou os erros esperados.

## Como conferir

- `pnpm install` em um clone limpo termina sem erro, e `pnpm exec node -v` mostra v26.14.0.
- `pnpm dev` sobe os dois apps no mesmo terminal: http://localhost:3000 mostra a página do Next, e http://localhost:3001 responde "Hello World!".
- `pnpm lint`, `pnpm format:check`, `pnpm typecheck` e `pnpm build` passam na raiz.
- Prova de que o estrito está ligado: escreva `const x: string = undefined` em um arquivo de cada app. O `pnpm typecheck` precisa falhar. Desfaça.
- Prova de que o CI barra: em um commit de teste, deixe uma variável sem uso. O CI do PR precisa ficar vermelho no lint. Desfaça e veja voltar ao verde.
- Na aba Actions do GitHub, o workflow aparece no PR e de novo depois do merge na `main`.

## Documentação consultada

- pnpm: [workspaces](https://pnpm.io/workspaces), [pnpm-workspace.yaml](https://pnpm.io/pnpm-workspace_yaml), [catálogos](https://pnpm.io/catalogs), [comandos recursivos](https://pnpm.io/cli/recursive), [package.json: `packageManager` e `devEngines`](https://pnpm.io/package_json), [`pmOnFail`](https://pnpm.io/settings/cli#pmonfail), [scripts de dependências (`strictDepBuilds`, `allowBuilds`)](https://pnpm.io/settings/build), [`minimumReleaseAge`](https://pnpm.io/settings/dependency-resolution#minimumreleaseage)
- Node.js: [versões e LTS](https://nodejs.org/en/about/previous-releases), [calendário de releases](https://github.com/nodejs/release#release-schedule)
- TypeScript: [anúncio do 6.0](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/), [anúncio do 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/), [referência do tsconfig](https://www.typescriptlang.org/tsconfig/)
- NestJS: [primeiros passos](https://docs.nestjs.com/first-steps), [guia de migração para a v12](https://docs.nestjs.com/migration-guide)
- Next.js: [ESLint no Next 16](https://nextjs.org/docs/app/api-reference/config/eslint), [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- ESLint e Prettier: [configuração flat do ESLint](https://eslint.org/docs/latest/use/configure/configuration-files), [typescript-eslint](https://typescript-eslint.io/getting-started/), [Prettier](https://prettier.io/docs/install)
- GitHub Actions: [sintaxe de workflow](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax), [`pnpm/setup`](https://github.com/pnpm/setup), [`actions/checkout`](https://github.com/actions/checkout), [permissões do `GITHUB_TOKEN`](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token)

## Quem implementa

O agente, por escolha da autora em 08/12/2026.
