# API separada em NestJS, com front em Next.js

O Next.js sozinho daria conta de front e servidor. Separamos a API em NestJS para praticar API REST, Node.js, Docker e CI/CD, que o levantamento de vagas aponta como prioridade. As regras do planner e o acesso ao banco ficam só na API, e o Next.js cuida só da interface.

## Considered Options

- **Só Next.js**: menos configuração e um deploy só, mas quase não treina back-end.
- **Vite + React**: geraria arquivos estáticos, sem um segundo servidor. Foi a recomendação da entrevista. O Next.js foi escolhido depois da comparação entre os dois.
- **Fastify ou Express**: mais simples que o NestJS, mas não aparecem no levantamento de vagas.

## Consequences

- São dois servidores Node para rodar e hospedar.
- Route Handlers e Server Actions não podem conter regra do planner, senão a mesma regra passa a existir em dois lugares.
- O front e a API podem discordar, por isso o contrato OpenAPI é publicado pela API e o CI compara os tipos gerados.
