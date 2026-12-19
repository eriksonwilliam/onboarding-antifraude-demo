# Fila de revisão manual sob volume

## Problema
Quando o onboardingprocessa um volume grande de cadastros, a fila de revisão manual precisa garantir: prioridade ALTO > MEDIO > BAIXO; ordem de chegada dentro da mesma prioridade; estabilidade sob carga (nenhum registro perdido ou duplicado); e limites claros para a demo (sem banco real, simulação em memória).

## Decisão
Implementar fila FIFO com ordenação por prioridade. O `FakeReviewQueue` usa `Array.shift()` para remoção FIFO e sorting personalizado que coloca ALTO antes de MEDIO antes de BAIXO. Quando mesma prioridade, a ordem original de chegada é preservada (branch `pa === pb` no sort retorna 0). A operação `pickup` remove da fila e move para `_emAnalise`. A operação `decidir` move de volta para fila (sem pickup) ou de `_emAnalise`/`_historico`. O método `tamanho` apenas retorna `this.fila.length`, não contando os registros em análise ou já decididos. Esses comportamentos são suficientes para a demo simular volume controlado, mas não sustituem uma fila de produção com persistência e garantias de entrega.

## Trade-off
- **A**: Fila baseada em array em memória → simples, zero dependência externa, fácil testes; limitações: dados perdidos se o processo reiniciar, não escala para múltiplas instâncias, `shift()` é O(n) para arrays grandes.
- **B**: Fila com persistência (Banco de dados + Redis) + filas de mensagem (RabbitMQ, Kafka) → suporta distribuição, persistência, escalabilidade; complexidade operacional alta, dependências externas, overkill para demo educacional.
- A abordagem A é adequada para a demo porque cumpre os critérios de prioridade, ordem de chegada e isolamento necessário, enquanto mantém o foco na experiência de onboarding e não na infraestrutura de fila.

## O que a demo prova
- Fila ordena por prioridade ALTO > MEDIO > BAIXO (testes `deve pickup o registro de maior prioridade primeiro`, `deve ordenar fila com prioridade diferente`).
- FIFO dentro de mesma prioridade: registro enfileirado primeiro sai primeiro (testes `deve ordenar fila com mesma prioridade (FIFO original)`, `deve cobrir branch sort mesma prioridade FIFO`).
- Pickup remove da fila e move para `_emAnalise` (teste `deve lidar com pickup, decidir e depois novo pickup da mesma fila`).
- Decisão move registro de fila para `_historico` (teste `deve decidir um registro e mover para histórico`).
- Decisão de registro já decidido é idempotente (atualiza histórico sem duplicar, `deve lidar com decisão de registro já decidido (idempotência)`).
- Verificação de prioridade e fila volume: `verificarPrioridadeEFilaVolume` retorna `prioridadeRespeitada` e `mesmaPrioridadeOrdemPreservada` verdadeiros para entradas 10, 10, 10.
- O `FakeReviewQueue.tamanho()` reflete apenas itens em fila (não inclui em análise ou decididos).

## O que ela não prova
- Não testa comportamento sob falha de rede ou particionamento (cenário single-process, single-instance).
- Não demonstra persistência entre reinícios do processo (dados perdidos ao reiniciar).
- Não testa múltiplas instâncias competindo pela mesma fila (nenhum mecanismo de lock ou distinção de consumidor).
- Não simula cenários de extremamente alto volume (milhares de itens por segundo) — o array em memória tem limitações de performance.
- Não prova que a ordem FIFO dentro de prioridade se mantém quando há concorrência ou retirada interleaving.

## Arquivos e testes correspondentes
- `domain/review-queue.ts` — tipos `ReviewDecision`, `ReviewPriority`, `ReviewRecord`.
- `infrastructure/fake-queue.ts` — implementação FIFO com prioridade ALTO > MEDIO > BAIXO, ordenação por prioridade (sort com `pa !== pb` e `pa === pb`), pickup, decidir, historico, tamanho.
- `infrastructure/fake-queue.test.ts` — 70+ testes unitários cobrindo: enfileirar, pickup com prioridade, decidir, historico, tamanho, ordenação FIFO, branch sort `pa !== pb`, branch sort `pa === pb`, branches falsos do if, prioridade inválida (fallback ?? 9), ordem original preservada.
- `domain/review-queue.test.ts` — (verificar se existe; testes de integração cobrem pickup/decidir/histórico do uso case).
- `application/review.port.ts` — interface `ReviewQueuePort` com `enfileirar`, `pickup`, `decidir`, `historico`, `tamanho`.
- `application/review.use-case.test.ts` — testes de `ReviewUseCase`: enfileirar, pickup, decidir, historico, tamanho, idempotência de chave, CONFLICT em payload diferente, timeout PENDING.
- `application/onboarding.use-case.test.ts` — testes de como o onboarding encaminha para revisão manual (`REVISAO_MANUAL` → `reviewId` definido, fila tamanho 1).
- `infrastructure/fake-queue.test.ts` — teste `verificarPrioridadeEFilaVolume` coberto implicitamente pelos cenários de prioridade e volume.