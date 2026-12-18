# Issue #3: Fila de Revisão Manual - Casos Intermediários

## Objetivo
Encaminhar cadastros simulados de risco intermediário para revisão manual, com prioridade e decisão auditável. A fila deve ser determinística e suportar operações de pickup, decisão e histórico.

## Escopo da Issue
- Tipos de decisão de revisão (aprovar, recusar, nova informação)
- Fila de revisão com priorização por risco e FIFO
- Registro de analista fictício e justificativa
- Tempo de espera simulado
- Histórico consultável

## Estrutura Proposta

```
onboarding-antifraude-demo/
├── domain/           # Regras de negócio puras
│   └── review-queue.ts    # Tipos e lógica da fila de revisão
├── application/      # Casos de uso + portas
│   └── review.use-case.ts   # Caso de uso de revisão
│   └── review.port.ts       # Interface da fila de revisão
├── infrastructure/   # Adapters simulados
│   └── fake-queue.ts    # Fila simulada (memória, FIFO + prioridade)
├── .github/workflows/
│   └── ci.yml          # Pipeline atualizado
├── openapi.json        # Já existe, será atualizado
├── PLAN.md             # Já existe, atualizado
└── README.md           # Já existe
```

## Critérios de Aceite
- [ ] Tipos de decisão de revisão definidos (APROVAR, RECUSAR, NOVA_INFO)
- [ ] Fila de revisão com priorização (risco alto primeiro, depois FIFO)
- [ ] Operações: enfileirar, pickup, decidir, historico
- [ ] Tempo de espera simulado (delay controlado)
- [ ] Registro de analista e justificativa fictícia
- [ ] Histórico completo consultável
- [ ] Testes com cobertura 100% (linha + branch)
- [ ] OpenAPI atualizado com novos endpoints
- [ ] CI pipeline verde

## Trade-off
- **A**: Fila simples FIFO, implementação direta.
- **B**: Fila com prioridade por risco + FIFO, permite evolução para fila real depois.
- **Recomendo B** — O domínio deve definir o contrato de prioridade desde o início.

## Próximos Passos
1. Criar tipos de decisão no domain
2. Criar porta no application
3. Implementar fake-queue no infrastructure
4. Escrever casos de uso
5. Escrever testes 100% cobertura
6. Atualizar OpenAPI
7. Verificar CI
8. PR para revisão