# Fila de revisão manual sob volume

## Problema
Quando o volume de cadastros cresce, a fila de revisão manual pode ficar congestionada. Sem critério de prioridade, casos de risco alto podem esperar tanto quanto casos de baixo risco. Sem ordem de chegada dentro da mesma prioridade, a experiência do analista e do usuário fica imprevisível. Além disso, simular escala ajuda a entender limites, mas não substitui medição em produção.

## Decisão
A demo usa uma fila simulada em memória com prioridade (ALTO > MEDIO > BAIXO) e ordem de chegada (FIFO) dentro da mesma prioridade. O pickup retorna sempre o registro de maior prioridade primeiro; entre registros da mesma prioridade, respeita a ordem original de enfileiramento. A escala é simulada localmente com um lote grande de cadastros fictícios (válidos, inválidos, duplicados, sinais sintéticos), medindo tempo total e itens por segundo. Os limites da demo são explicitados: sem banco real, sem concorrência real, sem promessa de desempenho de produção.

## Trade-off
- **Fila estrita FIFO:** justa na chegada, mas atrasa casos de risco alto.
- **Fila só por prioridade:** casos de baixo risco podem esperar indefinidamente (inanição).
- **Escolha da demo:** prioridade primeiro, FIFO dentro da prioridade. Simples e previsível, mas pode inanição de baixa prioridade sob carga contínua de alta prioridade — um limite conhecido da simulação.

## O que a demo prova
- A fila respeita prioridade ALTO > MEDIO > BAIXO no pickup (`infrastructure/fake-queue.ts`, `fake-queue.test.ts`).
- Dentro da mesma prioridade, a ordem de chegada (FIFO) é mantida (`fake-queue.test.ts`, teste de mesma prioridade).
- O volume simulado processa lote grande sem duplicar cadastro, sem perder decisão e sem misturar prioridade (`infrastructure/onboarding-demo.test.ts`, `README.md` seção escala).
- Reenvio com mesma chave de idempotência retorna duplicado e não cria novo registro nem nova decisão (`onboarding.use-case.test.ts`).

## O que a demo não prova
- Que a fila escala em produção com múltiplos analistas, banco de dados ou mensageria real (simulação em memória, single-thread).
- Que os números de itens por segundo ou tempo total valem para carga real (medidos localmente, dados fictícios).
- Que a prioridade elimina inanição de baixa prioridade sob carga sustentada (não há mecanismo de envelhecimento ou fairness na demo).

## Arquivos e testes correspondentes
- `domain/review-queue.ts` — tipos de decisão, prioridade e registro de revisão.
- `application/review.use-case.ts` — caso de uso de revisão com fila e idempotência.
- `application/review.port.ts` — interface da fila de revisão.
- `infrastructure/fake-queue.ts` — fila simulada com prioridade e FIFO.
- `infrastructure/fake-queue.test.ts` — testes de fila, prioridade, FIFO (100% cobertura).
- `infrastructure/onboarding-demo.ts` — simulação de escala com lote grande.
- `infrastructure/onboarding-demo.test.ts` — teste de escala, prioridade e idempotência sob volume.
- `README.md` — seção Escala (issue #5) com comportamento esperado da fila.

Vinculado à issue #6 do onboarding-antifraude-demo.
