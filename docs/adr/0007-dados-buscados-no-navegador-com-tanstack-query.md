# Dados buscados no navegador, com TanStack Query

O front busca e altera os dados da API no navegador, com TanStack Query, passando pelo [repasse de rotas do Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites) para que front e API pareçam a mesma origem. O Next.js cuida de rotas, layout, repasse e do redirecionamento de quem não entrou. O planner fica atrás do login, não precisa de SEO e vive de mutações pequenas, como concluir, arrastar e iniciar pomodoro. Por isso pesaram o cookie de sessão indo sozinho, a atualização otimista, a tela que aparece na hora mesmo com a API dormindo e as telas testáveis no Vitest.

## Considered Options

- **Busca no servidor, com Server Components e Server Actions**: é o modelo nativo do Next.js e entrega a tela pronta, mas obriga a repassar o cookie em cada chamada e o `Set-Cookie` do login, recarrega a rota inteira a cada ação, deixa a tela em branco enquanto a API acorda e tira do Vitest os componentes que buscam dados. Também abre espaço para regra do planner nas Server Actions, o que o [ADR 0002](0002-api-separada-em-nestjs-com-front-em-nextjs.md) proíbe.
- **Os dois, com busca prévia no servidor e hidratação no navegador**: junta tela pronta e interatividade, mas soma as complicações dos dois lados e exige um cache por requisição para não misturar contas (C1). O ganho é de web performance, que fica para depois da v1. Pode ser adotado tela por tela mais tarde, aproveitando as mesmas consultas.

## Consequences

- Toda tela começa no estado "carregando", que já faz parte das telas no Storybook.
- O navegador fala com o endereço do front, e o repasse leva as chamadas à API. Sem o repasse, entram CORS e cookie entre domínios, então a hospedagem precisa permitir isso (decisão de antes da spec da fase 4).
- Nenhum Route Handler ou Server Action chama a API para buscar dados de tela.
