# Fila de revisão manual sob volume: prioridade, ordem de chegada, escala simulada e limites da demo

## Problema

Quando o volume de cadastros aumenta, a fila de revisão manual precisa manter duas propriedades simultaneamente:
1. **Prioridade**: itens com prioridade ALTO devem ser atendidos antes de MEDIO, e MEDIO antes de BAIXO.
2. **Ordem de chegada**: dentro da mesma prioridade, os itens devem ser processados na ordem em que chegaram (FIFO).

A demo simula esse cenário com `verificarPrioridadeEFilaVolume`, que enfileira um mix de itens com prioridades controladas e depois esvazia a fila conferindo a ordem esperada.

## Decisão

A implementação usa `FakeReviewQueue` com estratégia de ordenação por prioridade na operação `pickup`:
- A fila interna mantém ordem FIFO de inserção.
- Ao chamar `pickup()`, a fila é temporariamente reordenada: ALTO no topo, depois MEDIO, depois BAIXO. Dentro da mesma prioridade, a ordem original de inserção é preservada.
- Após `pickup()`, o status do item muda para `EM_ANALISE` e ele é removido da fila principal para `_emAnalise`.

A função `verificarPrioridadeEFilaVolume` (em `infrastructure/onboarding-demo.ts`) testa isso com volumes iguais (10, 10, 10 = 30 itens):
- Ela enfileira os itens seguindo uma rotaçãoRound-robin (`i % 3 === 0` favorece ALTO) para simular enfileiramento intercalado.
- Depois, ela faz `pickup()` repetidamente até a fila esvaziar.
- A ordem esperada é: todos os ALTOs primeiro (na ordem de chegada), depois todos os MEDIOs, depois todos os BAIXOs.
- `prioridadeRespeitada` confirma que a ordem final confere com a esperada.
- `mesmaPrioridadeOrdemPreservada` confirma que, dentro de cada bloco de prioridade, a ordem original de chegada foi mantida.

### Estratégia de rotação no loop de enfileiramento:

```
if (ia < nAlto && (im >= nMedio || ib >= nBaixo || i % 3 === 0)) {
  prioridade = 'ALTO'  // sorteia ALTO quando possível, mas também como "escape" quando outras esgotaram
} else if (im < nMedio) {
  prioridade = 'MEDIO'
} else {
  prioridade = 'BAIXO'
}
```

Isso garante que, mesmo com volumes iguais, a prioridade ALTA se mantenha à frente, mas a cada 3º iteração há um "slot" extra para ALTO mesmo quando MEDIO e BAIXO ainda têm vagas, simulando cenário de prioridade alta sendo solicitada interativamente junto com as outras.

## Trade-off

| Aspecto | Ganho | Custo |
|---------|-------|-------|
| Prioridade rígida ALTO > MEDIO > BAIXO | Garante que casos de maior risco sejam tratados primeiro | Pode causar "fome de BAIXO" se volumes de ALTO forem constantemente maiores |
| Ordem de chegada dentro de prioridade | Mantém justiça FIFO, evita starvation dentro de cada categoria | Exige memória para registrar ordem de inserção |
| Simulação com rotação `i % 3` | Cenário realista de solicitações intercaladas ao longo do tempo | O padrão `i % 3` é artifício da demo; fila real pode ter padrões diferentes |

O risco de "fome" de prioridade BAIXO é mitigado no código pelo fato de o loop terminar após `total` iterações, garantindo que todos sejam enfileirados, e a verificação confirma que, no fim, a ordem é respeitada mesmo com o pattern de rotação.

## O que a demo prova

O `verificarPrioridadeEFilaVolume(10, 10, 10)` nos testes (`infrastructure/onboarding-demo.test.ts`) valida:
- `fila.nAlto === 10`, `fila.nMedio === 10`, `fila.nBaixo === 10` — contagens corretas
- `fila.ordem.length === 30` — total de 30 itens processados
- `fila.ordem.equals(fila.ordemEsperada)` — a ordem de pickup confere com a esperada
- `fila.prioridadeRespeitada === true` — prioridade ALTO > MEDIO > BAIXO foi mantida
- `fila.mesmaPrioridadeOrdemPreservada === true` — ordem de chegada dentro de cada prioridade foi preservada

Para o caso especial `verificarPrioridadeEFilaVolume(0, 0, 3)`, também valida que funciona quando duas prioridades têm tamanho zero.

## O que ela não prova

- Fila com pesos de prioridade diferentes (ex: ALTO peso 2, MEDIO peso 1)
- Concorrência real: múltiplos processos chamando `enfileirar` e `pickup` simultaneamente
- Tempo de permanência na fila (itens podem ficar horas ou dias antes de serem pickup)
- Integração com fila real (Kafka, RabbitMQ, SQS); o `FakeReviewQueue` é apenas um adapter de teste
- Efeito de itens com mesma prioridade mas IDs diferentes tendo "ordem de chegada" definida por timestamp vs. ordem de enfileiramento

## Links para arquivos e testes

- [`infrastructure/onboarding-demo.ts`] — função `verificarPrioridadeEFilaVolume`
- [`infrastructure/fake-queue.ts`] — adapter `FakeReviewQueue` com lógica de prioridade
- [`infrastructure/onboarding-demo.test.ts`] — testes `verificarPrioridadeEFilaVolume` (10, 10, 10 e 0, 0, 3)
- [`application/review.port.ts`] — porta `ReviewQueuePort` que o caso de uso usa
- [`application/onboarding.use-case.ts`] — caso de uso que enfileira para `REVISAO_MANUAL` com prioridade `MEDIO`