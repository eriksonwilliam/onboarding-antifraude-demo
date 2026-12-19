# Release v1.0.0 — Onboarding Antifraude Demo

**Data**: 2026-12-19

## Escopo

Esta release marca a versão estável 1.0.0 do repositório `onboarding-antifraude-demo`, um **demo educacional** com dados fictícios criado para estudar:

- Validação de documentos simulados
- Sinais de risco sintéticos
- Fila de revisão manual
- Idempotência em cadastros
- Arquitetura hexagonal (ports & adapters)

**O que esta release inclui:**

- 3 notas técnicas em `docs/posts/` sobre experiência de onboarding antifraude
- Tipagem TypeScript 100% coberta
- Suite de 90 testes com cobertura total
- Workflow CI configurado com gatilhos em branches `issue/**`
- Documentação em português (README, posts, licença)

## Commit Base

`d3819a1 feat: implement issue #6 - posts tecnicos sobre onboarding antifraude`

Merge da PR #15 na branch main, com squash merge. Issue #6 fechada, branch `issue/6-posts-tecnicos-onboarding-antifraude` apagada.

## CI Status

- **Última rodada**: `#50533712904` — conclusão: **success**
- Job `build-and-test`: todos os passos completed com sucesso
- TypeScript typecheck: sem erros
- Testes: 90/90 passando

## Testes e Cobertura

| Métrica | Total | Coberto | % |
|---------|-------|---------|---|
| Statements | 263 | 263 | 100% |
| Branches | 110 | 110 | 100% |
| Functions | 44 | 44 | 100% |
| Lines | 243 | 243 | 100% |

**90 testes** em 8 arquivos de teste (Vitest).

## TypeScript

- Versão: `^5.6.3` (devDependency)
- Script `"typecheck": "tsc --noEmit"` configurado no `package.json`
- **Sem erros** — `npx tsc --noEmit` passa limpo

## Licença

MIT. Autor: Erikson William Garcia de Souza.

> **Nota**: Não há arquivo `LICENSE` na raiz ainda. O texto abaixo pode ser usado para criação do arquivo, ou o release pode referenciar a convenção MIT com autor identificado.

## O que a demo prova

- ✅ Validação de formato de documento (campo `tipo`, regras de consistência)
- ✅ Sinais sintéticos de risco (sem consulta a birô real)
- ✅ Idempotência: reenvios com mesma chave não duplicam cadastro nem decisão
- ✅ Fila de revisão manual com prioridade (ALTO > MEDIO > BAIXO) e ordem de chegada
- ✅ Arquitetura hexagonal: domínio puro, aplicação atrás de portas, adapters isolados
- ✅ 100% de cobertura de código no núcleo (linhas + ramificações)

## O que a demo **não** prova

- ❌ Documentos, selfies, biometria ou dados pessoais reais
- ❌ Consulta a birôs de crédito ou bases públicas de identidade
- ❌ Decisão sobre pessoas reais ou abertura de contas
- ❌ Números de desempenho em produção (tempo total e itens/segundo são medidos em memória local, não constituem promessa de produção)
- ❌ Escala independente ou ciclos de deploy distintos

## Como rodar (local)

```bash
# Instalar dependências
npm install

# TypeScript typecheck
npm run typecheck

# Rodar testes com cobertura
npm test

# Ou diretamente:
npx tsc --noEmit          # typecheck
npx vitest run --coverage # testes + cobertura
```

## Arquivos novos nesta release

- `docs/posts/documento-nao-e-identidade-confiavel.md`
- `docs/posts/idempotencia-no-onboarding.md`
- `docs/posts/fila-revisao-manual-volume.md`

## Dependências (dev)

```json
{
  "devDependencies": {
    "@types/node": "^26.6.12",
    "@vitest/coverage-v8": "^5.1.2",
    "typescript": "^5.6.3",
    "vitest": "^5.1.2"
  }
}
```

## Pipeline CI (GitHub Actions)

Ordem: `install → lint → typecheck → test (com gate) → build → smoke`

- Gate de 100% cobertura (linha + branch) no núcleo — falha o build se cair
- Fluxo: push para `main` ou `issue/**` dispara CI
- Smoke test sobe o serviço de verdade e exercita o caminho principal

## Limites da demo

- Dados fictícios apenas — não usar com dados reais de clientes
- Sem integração com serviços externos (birôs, bancos, provedores de identidade)
- Isolado para estudo e portfólio — não é um serviço de produção
- Cobertura 100% no núcleo; adaptadores de infraestrutura real ficam fora da métrica de cobertura, mas compilam na CI

---

**Próximos passos (após aprovação):**

1. Criar arquivo `LICENSE` com texto MIT
2. Adicionar `"version": "1.0.0"` no `package.json`
3. Publicar release na GitHub
4. Postar no portfólio/LinkedIn (após aprovação explícita)

---

*Texto proposto para aprovação. Não publique ainda sem OK final.*