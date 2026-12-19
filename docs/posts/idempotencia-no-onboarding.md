# Idempotência no onboarding

## Problema
Mesma chave de idempotência com payloads diferentes deve ser rejeitada como conflito. Uma requisição em andamento (status PENDING) não deve ser tratada como concluída. E o efeito externo (enfileirar na fila, marcar no birô) deve ocorrer apenas uma vez, mesmo diante de reenvios.

## Decisão
Usar a chave de idempotência como unique identifier para o ciclo completo do cadastro: se a chave já terminou (COMPLETED), retorna o resultado cacheado com `duplicado: true`. Se a chave está em processamento (PENDING), reprocessa. Se a chave foi usada com o mesmo payload, retorna o resultado cacheado sem repetir efeito externo. Se a chave foi usada com payload diferente, lança CONFLICT. O armazenamento em memória (TTL de 5 minutos) evita que chaves órfãs permaneçam indefinidamente.

## Trade-off
- **A**: Chave única para todo o ciclo → simplifica o controle, mas pode impedir reenvios legítimos após longo tempo (chave expirada).
- **B**: Chave por operação (cada enfileirar/decidir tem sua própria chave) → mais flexível, mas aumenta o estado necessário e a complexidade do cliente.
- A abordagem adotada (chave única por cadastro) é recomendada para a demo porque garante que o mesmo cadastro não se torne dois registros decisionais, mantendo a consistência do resultado final.

## O que a demo prova
- Reenviar mesma chave de idempotência retorna resultado cacheado com `duplicado: true` (teste `deve retornar resultado cacheado com duplicado true para mesma chave de idempotência`).
- Chave PENDING (não COMPLETED) força reprocessamento (teste `deve reprocessar quando entrada está PENDING`).
- Mesma chave com payload diferente lança CONFLICT (teste `deve lançar CONFLICT para mesma chave com payload diferente`).
- Reenvio de revisão manual com mesma chave não duplica fila nem decisão (teste `deve não duplicar fila nem decisão ao reenviar revisão manual com mesma chave`).
- O `FakeIdempotencyStore` usa TTL de 5 minutos (`DEFAULT_TTL_MS = 5 * 60 * 1000`).

## O que ela não prova
- Não simula expiração de chave seguida de novo cadastro (a chave expirada seria tratada como inexistente após TTL).
- Não testa cenário de redepartition ou perda de estado em ambiente distribuído.
- Não cobre payloads extremamente grandes ou tipos de dado não serializáveis.

## Arquivos e testes correspondentes
- `domain/idempotency.ts` — tipos `IdempotencyKey`, `IdempotencyStatus`, `IdempotencyEntry` e constante `DEFAULT_TTL_MS`.
- `infrastructure/fake-idempotency-store.test.ts` — 9 testes unitários com cobertura 100%.
- `application/idempotency.port.ts` — interface `IdempotencyStorePort` com `get`, `set`, `markProcessing`, `markCompleted`, `cleanupExpired`.
- `application/onboarding.use-case.test.ts` — testes completos do `OnboardingUseCase.cadastrar` cobrindo idempotência (chave inexistente, chave COMPLETED, chave PENDING, documento inválido, sinal RISCO_ALTO, sinal DIVERGENCIA_CADASTRAL, reenvio de revisão).
- `infrastructure/fake-idempotency-store.ts` — adaptador em memória com TTL e status PENDING/COMPLETED.
- `application/review.use-case.test.ts` — testes de idempotência no `ReviewUseCase.enfileirar` e `ReviewUseCase.decidir` (mesma chave → cache, payload diferente → CONFLICT, chave PENDING → timeout/wait).