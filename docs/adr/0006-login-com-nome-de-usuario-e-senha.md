# Login com nome de usuário e senha, com contas criadas à mão

Na v1, a pessoa entra com nome de usuário e senha, e as contas são criadas pela autora por um comando na API, sem cadastro no planner. A sessão fica em cookie seguro e é guardada no banco, para que sair ou trocar a senha a encerre na hora. Substitui o [ADR 0005](0005-login-google-com-sessao-em-cookie.md): o Google não treina hash de senha nem sessão própria, e o cadastro com e-mail exige um serviço de envio e um domínio próprio, o que quebra o custo zero.

## Considered Options

- **Só Google (ADR 0005)**: treina OAuth, que aparece nas vagas, mas deixa a senha e a sessão com outro serviço. Fica para depois da v1.
- **Cadastro com e-mail e código de verificação**: exige envio por API, porque a Render gratuita bloqueia SMTP, e um domínio próprio para o e-mail chegar. Fica para depois da v1, junto da recuperação de senha.
- **JWT**: não pode ser revogado antes de expirar sem uma lista de bloqueio. Só entra se aparecer um uso real, como um segundo cliente.

## Consequences

- Nenhuma senha entra no repositório. O comando pede a senha e grava só o hash, e a senha só muda por ele, encerrando todas as sessões da conta.
- A forma de entrar fica separada da conta, para que e-mail e Google cheguem depois como novas formas de entrar na mesma conta. A conta de demonstração é uma conta sem forma de entrar além da própria sessão.
- Não há limite de tentativas de login até o primeiro deploy, que só vai ao ar com ele, contado por IP e nome de usuário.
- O cookie precisa funcionar entre o endereço do front e o da API, então a hospedagem é decidida antes da spec do login.
- Os testes de ponta a ponta entram criando uma conta pelo mesmo comando.
