# My Planner

Planner pessoal para organizar tarefas por dia e por semana e medir o tempo gasto em cada uma. Este glossário fixa as palavras usadas em specs, telas, tickets e conversas. Entre parênteses está o nome usado no código.

## Contas

**Conta** (`Account`):
O espaço de uma pessoa no planner. Tudo que existe no planner pertence a uma única conta.
_Avoid_: Usuário, perfil, workspace

**Nome de usuário** (`username`):
O nome único com que a pessoa entra em uma conta.
_Avoid_: Login, nome de acesso, usuário (sozinho)

**Sessão** (`Session`):
O período em que um aparelho fica conectado a uma conta, do login até sair ou expirar.
_Avoid_: Login (para o período), pomodoro

**Conta de demonstração** (`DemoAccount`):
Uma conta temporária com dados de exemplo, criada para quem quer conhecer o planner sem ter uma conta. O acesso a ela termina em 24 horas.
_Avoid_: Convidado, conta de teste

## Tarefas

**Tarefa** (`Task`):
Algo a fazer, sem hora marcada. Pertence sempre a uma semana e pode ou não ter um dia dentro dela.
_Avoid_: To-do, item, atividade, meta

**Compromisso** (`Appointment`):
Algo com hora marcada, como uma consulta às 16h. Não é uma tarefa.
_Avoid_: Evento, tarefa com hora

**Semana** (`Week`):
O período de segunda a domingo, no fuso horário da conta.

**Dia planejado** (`plannedDay`):
O dia em que a pessoa pretende fazer a tarefa. É independente do dia em que ela foi concluída.
_Avoid_: Data, prazo, vencimento

**Sem dia** (`unscheduled`):
Situação da tarefa que pertence a uma semana, mas ainda não tem um dia planejado.
_Avoid_: Backlog, inbox, meta da semana

**Concluída** (`completed`):
Situação da tarefa que a pessoa marcou como feita. Guarda o dia em que isso aconteceu, e a tarefa pode ser reaberta.
_Avoid_: Finalizada, completa (reservado ao pomodoro)

**Atrasada** (`overdue`):
Situação da tarefa não concluída cujo dia planejado já passou ou, se estiver sem dia, cuja semana já passou.
_Avoid_: Pendente, vencida

**Adiamento** (`Postponement`):
A mudança de uma tarefa atrasada para outro dia ou outra semana. Só acontece por escolha da pessoa.
_Avoid_: Rollover, reagendamento automático

**Excluída** (`deleted`):
Situação da tarefa que saiu de todas as listas. O tempo gasto nela continua contando no total do dia.
_Avoid_: Arquivada, removida

## Tempo

**Estimativa** (`estimate`):
Quantos minutos a pessoa acha que uma tarefa vai levar. É opcional e fica travada enquanto a tarefa estiver concluída.
_Avoid_: Duração, previsão

**Tempo gasto** (`timeSpent`):
Os minutos de foco de uma tarefa, somando os trechos de pomodoro e os registros manuais. Tempo pausado não entra.
_Avoid_: Duração real, horas trabalhadas

**Registro manual** (`ManualEntry`):
Minutos que a pessoa lança em uma tarefa, em um dia, sem ter usado pomodoro. Aparece identificado como manual.
_Avoid_: Ajuste, lançamento

## Pomodoro

**Pomodoro** (`Pomodoro`):
Um período de foco com duração definida, formado por um ou mais trechos. Pertence ao dia em que começou, e só um pode estar em andamento por conta.
_Avoid_: Sessão, timer, ciclo

**Trecho** (`Segment`):
Um intervalo contínuo de foco dentro de um pomodoro, ligado a no máximo uma tarefa. Pausar ou trocar de tarefa fecha o trecho atual.
_Avoid_: Parte, bloco

**Trecho avulso** (`unlinkedSegment`):
Um trecho sem tarefa, que pode ser ligado a uma tarefa depois. Um pomodoro avulso é o que só tem trechos avulsos.
_Avoid_: Trecho livre, sem dono

**Pomodoro completo** (`fullPomodoro`):
Um pomodoro cujo foco chegou à duração definida. Só ele conta para o descanso longo.
_Avoid_: Pomodoro concluído

**Encerrar** (`endEarly`):
Terminar um pomodoro antes da duração definida. O tempo já feito conta como tempo gasto, mas o pomodoro não fica completo.
_Avoid_: Cancelar, interromper

**Pausar** (`pause`):
Congelar um pomodoro em andamento, sem contar o tempo parado. Depois de 2 horas pausado, ele é encerrado.
_Avoid_: Pausa (para o intervalo entre pomodoros)

**Descanso** (`Break`):
O intervalo entre pomodoros, que pode ser curto ou longo. Começa por escolha da pessoa.
_Avoid_: Pausa, intervalo
