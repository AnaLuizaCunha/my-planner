# Pomodoro em trechos, com o relógio na API

Um pomodoro é guardado como uma sequência de trechos com início e fim, cada um ligado a no máximo uma tarefa, e o fim previsto é calculado a partir do que a API registrou. Um modelo mais simples, com um timer no navegador e um pomodoro por tarefa, perderia o tempo ao fechar a aba e não permitiria pausar, trocar de tarefa no meio nem continuar sem tarefa.

## Consequences

- O fim do pomodoro não depende de aba aberta nem da API acordada. No plano gratuito da Render, por exemplo, a API é suspensa após 15 minutos sem requisições, menos que os 25 de um pomodoro.
- Ao voltar depois do fim, o pomodoro conta como completo, com a duração definida e nunca mais que ela.
- O encerramento após 2 horas pausado também precisa ser calculado na leitura, sem depender de uma rotina agendada.
