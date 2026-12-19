# Idempotência no onboarding

## Problema
Reenviar a mesma requisição de cadastro pode criar registros duplicados, decisões conflitantes ou efeitos colaterais inesperados (dupla entrada na fila de revisão, dupla cobrança, dupla notificação). Em ambientes distribuídos, a mesma chave de idempotência pode chegar com payload diferente, ou uma requisição pode estar em processamento enquanto outra com a mesma chave chega, gerando corrida de condições.

## Decisão
A demo armazena, para cada chave de idempotência, o hash do payload, um resumo, o status (processando ou concluído) e o resultado. Na primeira requisição, a chave é marcada como processando antes de qualquer efeito externo. Se a mesma chave retornar enquanto ainda está processando, a segunda requisição aguarda a conclusão e reusa o resultado (efeito externo não duplicado). Se a chave já estiver concluída, retorna o resultado cacheado com `duplicado: true`. Se a mesma chave for usada com payload diferente, lança erro de conflito. Isso vale tanto para cadastro quanto para revisão manual.

## Trade-off
- **Sem idempotência:** simples, mas reenvios duplicam cadastros e decisões.
- **Idempotência apenas por chave (ignorando payload):** impede duplicatas, mas aceita silenciosamente payloads diferentes com a mesma chave, o que mascara erros de integração.
- **Escolha da demo:** chave + hash de payload + detecção de requisição em andamento. Mais seguro, mas exige que o cliente gere e reutilize a mesma chave corretamente, e adiciona complexidade de estado (PENDING/COMPLETED, TTL, timeout de espera).

## O que a demo prova
- Mesma chave + mesmo payload → resultado cacheado, não duplica cadastro nem entrada na fila (`application/onboarding.use-case.ts`, `application/review.use-case.ts`).
- Mesma chave + payload diferente → erro de conflito, não sobrescreve o efeito anterior (`review.use-case.test.ts`).
- Requisição em andamento (status PENDING) → segunda requisição aguarda e reusa o resultado, sem executar o efeito externo duas vezes (`review.use-case.test.ts`, testes de timeout e PENDING).
- Efeito externo (enfileirar na fila, decidir revisão) não é duplicado quando a chave já foi processada.

## O que a demo não prova
- Comportamento sob falha de rede real, reinício de serviço ou perda de memória (o armazenamento é em memória, não persistente).
- Consistência em ambiente distribuído com múltiplas instâncias (não há banco de dados, lock distribuído ou transação real).
- Qualquer número de produção de taxa de duplicação ou latência de reenvio (dados fictícios, simulação local).

## Arquivos e testes correspondentes
- `domain/idempotency.ts` — tipos e constantes de idempotência.
- `domain/idempotency.ts` e `DEFAULT_TTL_MS` — TTL de expiração das entradas.
- `application/idempotency.port.ts` — interface do armazenamento de idempotência.
- `application/onboarding.use-case.ts` — cadastro com idempotência (duplicado, PENDING reprocessa).
- `application/onboarding.use-case.test.ts` — testes de idempotência de cadastro (100% cobertura).
- `application/review.use-case.ts` — enfileirar e decidir com idempotência, conflito de payload, espera PENDING.
- `application/review.use-case.test.ts` — testes de conflito, PENDING, timeout (100% cobertura).
- `infrastructure/fake-idempotency-store.ts` — armazenamento simulado com TTL.
- `infrastructure/fake-idempotency-store.test.ts` — testes do armazenamento (100% cobertura).

Vinculado à issue #6 do onboarding-antifraude-demo.
