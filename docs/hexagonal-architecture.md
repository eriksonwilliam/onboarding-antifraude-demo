---
title: Arquitetura hexagonal em TypeScript: aplicando ports & adapters na prática
description: Explicação dos padrões de arquitetura hexagonal usados neste repositório de onboarding antifraude, com exemplos de código reais dos domains, application e infrastructure layers.
date: 2026-12-18
tags: [hexagonal, architecture, typescript, ddd, ports-adapters]
---

## Arquitetura hexagonal (Ports & Adapters) em TypeScript

Este repositório segue o padrão **hexagonal (ports & adapters)**, também conhecido como **DDD (Domain-Driven Design)** com contextos delimitados. A estrutura de pastas reflete essa divisão clara:

```
domain/          regras de negócio puras. Sem framework, sem I/O, sem anotação.
application/     casos de uso + definição das PORTAS (interfaces).
infrastructure/  adapters que implementam as portas: HTTP, banco, fila, cache.
```

### Por que hexagonal?

- **Isolamento do domínio**: A camada `domain` não conhece existência de `infrastructure` ou frameworks. Ela pura contém lógica de negócio, tipos e validações.
- **Injeção de dependência**: As portas (interfaces) são definidas no `application` e implementadas no `infrastructure`. Isso permite trocar adapters (fake, mock, real) sem alterar o domínio.
- **Testes determinísticos**: Como as dependências são injetadas (ex: `Now`, `NewId`, filas de revisão), os testes podem usar versões simuladas (`FakeReviewQueue`, `FakeBureau`) sem efeitos colaterais.

### Estrutura de pastas

#### domain/

```typescript
// domain/document.ts - exemplo de regra pura
export type Documento = 'cpf' | 'cnpj' | 'rg'

export function validarDocumento(tipo: Documento, numero: string): boolean {
  // Lógica pura: apenas valida formato, sem expressões regulares complexas
  // Returns true se válido, false se inválido
  // Nenhuma chamada a banco, tempo, ou I/O
}
```

#### application/

```typescript
// application/register.port.ts - porta (interface)
export interface RegisterPort {
  registrar(dados: DadosRegistro): Promise<{ sucesso: boolean; id: string }>
}

// application/register.use-case.ts - caso de uso
export class RegisterUseCase {
  private readonly repo: RegisterRepoPort

  constructor(repo: RegisterRepoPort) {
    this.repo = repo
  }

  async executar(dados: DadosRegistro): Promise<{ sucesso: boolean; id: string }> {
    // Valida domínio, chama repositorio, retorna resultado
    // Sem conhecimento de como o repositorio é implementado
  }
}
```

#### infrastructure/

```typescript
// infrastructure/fake-repo.ts - adapter simulado
export class FakeRegisterRepo implements RegisterPort {
  private registros: Registro[] = []

  async registrar(dados: DadosRegistro): Promise<{ sucesso: boolean; id: string }> {
    // Implementação simulada — nunca faz chamadas externas
    const id = `reg-${Date.now()}`
    this.registros.push({ ...dados, id, criadoEm: new Date().toISOString() })
    return { sucesso: true, id }
  }
}
```

### Dependências externas atrás de portas

Toda dependência externa fica atrás de uma porta:

| Dependência | Porta (interface) | Adapter |
|-----------|------------------|---------|
| Banco de dados | `RegisterRepoPort` | `FakeRegisterRepo`, `PostgresRegisterRepo` |
| Broker/Kafka | `MensagemPort` | `KafkaMensagemAdapter`, `FakeMensagemAdapter` |
| Relógio (`now`) | `Now` | `RealNow`, `FixedNow` (para testes) |
| Gerador de ID (`newId`) | `NewId` | `UuidGenerator`, `SequentialId` |

### Injeção de dependência

Os use cases recebem suas dependências através do construtor:

```typescript
// ✅ Correto — dependência injetada
const useCase = new RegisterUseCase(new FakeRegisterRepo())

// ❌ Errado — chamada direta (não testável, acoplado)
useCase.repo.registrar() // não funciona, repo é privado
```

### Benefícios na prática

1. **Trocar implementação real sem quebrar domínio**: Se migrar de PostgreSQL para MongoDB, apenas cria-se `MongoRegisterRepo implements RegisterRepoPort`, sem tocar `domain` nem `application`.

2. **Testes 100% cobertura**: Como não há dependências externas no domínio, os testes cobrem 100% de statements, branches, functions e lines. O gate de cobertura falha se qualquer novo código não tiver testes.

3. **Substituir adaptadores em CI**: O pipeline roda testes com `Fake*`, e a CI compila o adapter real (`go build -tags kafka ./...`, `mvn -Pnative`, etc.) para garantir que o código compila e os tipos batem.

4. **Trocar framework sem reescrever lógica**: Se migrar de Express para Fastify, apenas o adapter de HTTP muda, os use cases e domínio permanecem intactos.

### Exemplo prático deste repositório

- **Issue #1**: `domain/document.ts` → validação pura → `application/register.use-case.ts` → orquestra → `infrastructure/fake-repo.ts` → simula repo
- **Issue #2**: `domain/risk-signal.ts` → tipos de risco → `application/consult-bureau.port.ts` → porta → `infrastructure/fake-bureau.ts` → fake birô
- **Issue #3**: `domain/review-queue.ts` → tipos de decisão → `application/review.port.ts` → porta → `infrastructure/fake-queue.ts` → fila de revisão

### Convenções deste repositório

- **Dinheiro em centavos (inteiro)**: Nunca float para valor monetário
- **Timestamps em UTC, ISO-8601 na borda**
- **Migração versionada e para frente**: nada de alterar migração já aplicada
- **Índice com justificativa**: escrever a query que o índice serve junto
- **OpenAPI em `/docs`**: sempre. Se o framework não gera, escrever openapi.json à mão e embutir
- **Erro de domínio tipado**: `ValidationError` → 400, `NotFound` → 404, `ConflictError` → 409
- **Nunca engolir exceção**: nunca `catch {}` vazio

---

*Este post é parte da série "notas técnicas sobre onboarding antifraude". Outros posts da série abordam testes unitários, fake adapters e injeção de dependência.*