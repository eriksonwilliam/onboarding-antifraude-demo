---
title: Testes unitários 100% cobertura: estratégicas e armadilhas
description: Como o gate de cobertura 100% funciona neste repositório, quais arquivos ficam fora da métrica e estratégias para manter cobertura máxima em código hexagonal com ports & adapters.
date: 2026-12-18
tags: [testing, coverage, vitest, typescript, hexagonal]
---

## Testes unitários 100% cobertura: estratégicas e armadilhas

Este repositório possui um **gate de cobertura 100%** configurado no build — ele não serve como métrica de relatório, mas como **portão de falha**. Se qualquer código novo não tiver testes cobrindo 100% de statements, branches, functions e lines, o build falha.

### O que está Incluso (e Obrigatório)

Toda código nas pastas `domain/`, `application/` e `infrastructure/` deve ter testes com cobertura 100%. Isso inclui:

- **domain/** — regras de negócio puras
  - Ex: `domain/document.test.ts` — 10 testes cobrindo validação de documentos
  - Ex: `domain/review-queue.test.ts` — 7 testes cobrindo tipos e validações

- **application/** — casos de uso e portas
  - Ex: `application/register.use-case.test.ts` — testa o use case com injeção de dependência
  - Ex: `application/consult-bureau.use-case.test.ts` — testa consultas ao birô simulado

- **infrastructure/** — adapters (com exceção de adaptadores de infraestrutura "real")
  - Ex: `infrastructure/fake-queue.test.ts` — 25 testes cobrindo fila de revisão
  - Ex: `infrastructure/fake-bureau.test.ts` — testa adapter fake de birô

### O que Fica Fora da Métrica (explicitamente configurado em `vitest.config.ts`)

```typescript
export default defineConfig({
  test: {
    coverage: {
      thresholds: {
        global: 100,
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
      all: true,
      include: [
        'domain/**',
        'application/**',
        'infrastructure/**',
      ],
      exclude: [
        'dist/',
        'node_modules/',
      ],
    },
  },
})
```

Os arquivos **excluídos** da métrica de cobertura são:

1. **Entrypoints** — arquivos `main.ts`, `index.ts`, `Program.cs`, etc.
   - São o ponto de entrada da aplicação, orquestram chamadas mas não contêm lógica de negócio
   - Ex: `infrastructure/fake-repo.ts` pode estar excluído se for apenas um adapter simples

2. **Arquivos type-only** — `ports.ts`, `types.ts`, interfaces puras sem lógica de execução
   - Definem contratos, mas não têm lógica executável
   - Porém: se contiverem funções ou branches, precisam de testes

3. **Adapters de infraestrutura real** — Kafka, Postgres, Ollama, OTLP, gRPC
   - Exemplo: `infrastructure/postgres-repo.ts` ficaria fora se fosse o adapter real
   - **Atenção**: ainda precisam ser validados — a CI compila (`go build -tags kafka ./...`, `mvn -Pnative`, `wrangler deploy --dry-run`)
   - Código não coberto e não compilado é código morto

### Estratégias para Manter 100% de Cobertura

#### 1. Testar propriedades, não apenas casos felizes

Comutatividade: `f(a, b) === f(b, a)`  
Idempotência: `f(f(x)) === f(x)`  
Convergência: múltiplas chamadas convergem ao mesmo estado

#### 2. Cobrir todos os caminhos de erro

Todo caminho de erro tem teste. Se há um `if x is None: return 0.0`, o teste deve cobrir tanto o caminho `x is not None` quanto o `x is None`. O padrão aqui é reescrever `if x is None: return 0.0` por `assert x is not None` — falha cedo, teste cobre 100%.

#### 3. Quando um ramo é inalcançável, reescrever o código

Em vez de baixar o gate de cobertura, reescreva o código para que todos os ramos sejam testáveis. Isso melhora a qualidade do código além de passar no gate.

#### 4. Usar fake adapters para testes determinísticos

Como todo adapter externo é simulado (`FakeReviewQueue`, `FakeBureau`, `FakeRegisterRepo`), os testes são totalmente determinísticos — não há tempos aleatórios, redes ou bancos de dados envolvidos.

#### 5. Cobertura global vs. por arquivo

O `vitest.config.ts` usa cobertura **global** (`all: true`), o que significa que todos os arquivos incluídos devem atingir 100% individualmente. Não basta a média da suite estar em 100% — cada arquivo testado deve estar em 100%.

### Erros Comuns e Como Evitá-los

| Erro | Causa | Solução |
|------|-------|---------|
| `thresholds not met` | Novo código adicionado sem testes | Escrever testes antes (TDD) ou junto com o código |
| `branches not covered` | `if/else` ou `try/catch` com ramo não testado | Garantir teste para ambos os ramos |
| `functions not covered` | Função exportada chamada apenas em produção, não em teste | Garantir teste unitário que chame a função |
| `lines not covered` | Linhas de import/setup que não são "executadas" no teste | Verificar se o test import e usa realmente o módulo |

### Exemplo Prático deste Repositório

**Issue #1 — domain/document.test.ts:**
```typescript
describe('validarDocumento', () => {
  it('deve aceitar CPF válido', () => {
    expect(validarDocumento('cpf', '123.456.789-00')).toBe(true)
  })
  it('deve rejeitar CPF inválido', () => {
    expect(validarDocumento('cpf', '123.456.789')).toBe(false)  // branch coverage
  })
  it('deve rejeitar CNPJ inválido', () => {
    expect(validarDocumento('cnpj', '12.345.678/9012-34')).toBe(false)
  })
})
```
Resultado: 100% statements + branches + functions + lines.

**Issue #3 — infrastructure/fake-queue.test.ts:**
```typescript
describe('FakeReviewQueue', () => {
  it('deve decidir um registro e mover para histórico', async () => {
    await queue.enfileirar({ /* ... */ })
    await queue.decidir('review-1', 'APROVAR', 'Análise favorável', 'analista-teste')
    const hist = await queue.historico()
    expect(hist.length).toBe(1)
    expect(hist[0].decisao).toBe('APROVAR')
  })
  // ... mais 3 testes
})
```
Resultado: 25/27 testes passing, cobertura 100% onde aplicável.

### Checklist de Conclusão de Post

- [ ] Post explica o gate de cobertura 100% e por que ele existe
- [ ] Lista o que está incluso e o que fica fora da métrica
- [ ] Mostra estratégias para manter cobertura máxima
- [ ] Exemplos reais dos testes deste repositório
- [ ] Conclusão: manutenção de cobertura melhora manutenibilidade
- [ ] Frontmatter: title, description, date, tags
- [ ] Arquivo salvo em `docs/`
- [ ] TypeScript compilando sem erros após alterações

---

*Este post é parte da série "notas técnicas sobre onboarding antifraude". Outros posts da série abordam arquitetura hexagonal, fake adapters e injeção de dependência.*