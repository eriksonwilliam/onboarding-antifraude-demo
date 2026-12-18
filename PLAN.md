# Issue #1: Plano Curto - Onboarding Antifraude Demo

## Objetivo
Implementar a estrutura básica do domínio seguindo os padrões hexagonais (ports & adapters) estabelecidos, com foco em:
- Validação de documentos fictícios
- Caso de uso de cadastro simulado
- Interface para "bió" simulado
- Fila de revisão manual simulada

## Escopo da Issue
- Criar pacote `domain/` com regras de negócio puras
- Criar pacote `application/` com casos de uso e portas (interfaces)
- Criar pacote `infrastructure/` com adapters simulados
- Adicionar testes de cobertura 100% (linha + branch)
- Gerar artefatos de documentação (OpenAPI em /docs)

## Estrutura Proposta

```
onboarding-antifraude-demo/
├── domain/           # Regras de negócio puras
│   └── document.ts   # Validador de documento fictício
├── application/      # Casos de uso + portas
│   └── register.use-case.ts  # Caso de uso de registro
│   └── register.port.ts      # Interface do repositório
├── infrastructure/   # Adapters simulados
│   └── fake-repo.ts    # Implementação falsa de repositório
│   └── fake-bureau.ts  # Simulador de birô fictício
├── .github/workflows/
│   └── ci.yml          # Pipeline: install → lint → typecheck → test → build → smoke
├── openapi.json        # OpenAPI servido em /docs
└── README.md           # Já existe
```

## Critérios de Aceite
- [ ] Estrutura de pastas seguindo hexagonal architecture
- [ ] Domínio não conhece infraestrutura (dependências ficam atrás de portas)
- [ ] Injeção de dependências (Now, NewID simulados)
- [ ] Testes unitários com cobertura 100% (linha + branch)
- [ ] Nenhum arquivo `main.go`, `main.py`, etc. (entrypoint fora da métrica)
- [ ] Adapter real compila na CI (ainda que simulado)

## Trade-off
- **A**: Mais simples, acopla domínio a implementações falsas diretas no application.
- **B**: Desacopla totalmente com portas/interfaces, custa 2 arquivos a mais.
- **Recomendo B** — O domínio deve ficar limpo para poder trocar o birô/fake repo por um real depois.

## Próximos Passos
1. Criar estrutura de pastas e arquivos
2. Implementar domínio (validação de documento)
3. Implementar aplicação (casos de uso com portas)
4. Implementar infrastructure (adapters simulados)
5. Escrever testes com cobertura 100%
6. Configurar OpenAPI /docs
7. Criar pipeline CI
8. Abrir PR para revisão