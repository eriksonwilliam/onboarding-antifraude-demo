# Issue #2: Birô Simulado - Sinais Sintéticos de Risco

## Objetivo
Simular respostas de um birô de identidade e risco, com sinais sintéticos e comportamento previsível para testes. O birô nunca faz chamadas externas reais — tudo é determinístico.

## Escopo da Issue
- Definir tipos de sinais de risco (sem risco, divergência cadastral, risco elevado)
- Caso de uso de consulta ao birô simulado
- Latência e timeout simulados
- Registro da consulta fictícia e versão das regras
- Nenhuma chamada externa real

## Estrutura Proposta

```
onboarding-antifraude-demo/
├── domain/           # Regras de negócio puras
│   └── risk-signal.ts    # Tipos e enumerações de sinais de risco
├── application/      # Casos de uso + portas
│   └── consult-bureau.use-case.ts  # Caso de uso de consulta
│   └── consult-bureau.port.ts      # Interface do birô
├── infrastructure/   # Adapters simulados
│   └── fake-bureau.ts    # Implementação falsa de birô
├── .github/workflows/
│   └── ci.yml          # Pipeline atualizado
├── openapi.json        # Já existe, será atualizado
├── PLAN.md             # Já existe, atualizado
└── README.md           # Já existe
```

## Critérios de Aceite
- [ ] Tipos de sinal de risco definidos (sem risco, divergência, risco elevado)
- [ ] Caso de uso consulta-bureau retorna sinal determinístico
- [ ] Latência simulada (delay controlado)
- [ ] Timeout encaminha para revisão ou nova tentativa
- [ ] Nenhuma chamada externa real é feita (mock completo)
- [ ] Testes com cobertura 100% (linha + branch)
- [ ] OpenAPI atualizado com novos endpoints

## Trade-off
- **A**: Simples, sinais em enum fixo.
- **B**: Desacoplado com porta (interface), permite trocar regras depois.
- **Recomendo B** — O domínio deve definir o contrato e a infraestrutura simula.

## Próximos Passos
1. Criar tipos de risco no domain
2. Criar porta no application
3. Implementar fake-bureau no infrastructure
4. Escrever casos de uso
5. Testes 100% cobertura
6. Atualizar OpenAPI
7. Verificar CI
8. PR para revisão