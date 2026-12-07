---
status: superseded by ADR-0006
---

# Login com Google e sessão em cookie

O login é só pelo Google (OAuth), com a sessão em cookie seguro, mais uma conta de demonstração temporária para quem quer conhecer o planner sem cadastro. E-mail e senha foram descartados porque exigem guardar senhas e cuidar de recuperação por e-mail. JWT aparece nas vagas, mas só entra se houver um uso real: com um único cliente web, o cookie de sessão é mais simples e pode ser revogado na hora.

## Consequences

- O cookie precisa funcionar entre o endereço do front e o da API, então a hospedagem tem que ser decidida antes da spec de login.
- Testes de ponta a ponta precisam de uma forma de entrar sem passar pelo Google.
