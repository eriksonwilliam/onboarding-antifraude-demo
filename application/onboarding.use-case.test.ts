//
// application/onboarding.use-case.test.ts
// Testes unitários para OnboardingUseCase com idempotência — cobertura 100%.
//
import { describe, it, expect, beforeEach } from 'vitest'
import { OnboardingUseCase } from './onboarding.use-case'
import { FakeReviewQueue } from '../infrastructure/fake-queue'
import { FakeIdempotencyStore } from '../infrastructure/fake-idempotency-store'

function entradaBase(overrides: {
  idempotencyKey?: string
  tipo?: 'cpf' | 'cnpj' | 'rg' | 'passaporte'
  numero?: string
  sinalRisco?: 'SEM_RISCO' | 'DIVERGENCIA_CADASTRAL' | 'RISCO_ALTO'
} = {}) {
  return {
    idempotencyKey: overrides.idempotencyKey ?? 'idem-1',
    documento: {
      tipo: overrides.tipo ?? 'cpf',
      numero: overrides.numero ?? '123.456.789-00',
    },
    sinalRisco: overrides.sinalRisco ?? 'SEM_RISCO',
  }
}

describe('OnboardingUseCase.cadastrar', () => {
  let store: FakeIdempotencyStore
  let queue: FakeReviewQueue
  let useCase: OnboardingUseCase

  beforeEach(() => {
    store = new FakeIdempotencyStore()
    queue = new FakeReviewQueue()
    useCase = new OnboardingUseCase(store, queue)
  })

  // --- idempotência: chave inexistente (existing null) ---
  it('deve cadastrar aprovado quando chave é inexistente e documento é válido sem risco', async () => {
    const resultado = await useCase.cadastrar(entradaBase())

    expect(resultado.duplicado).toBe(false)
    expect(resultado.resultado).toBe('APROVADO')
    expect(resultado.reviewId).toBeUndefined()
    expect(resultado.motivo).toBeUndefined()
    expect(resultado.processadoEm).toBeDefined()

    const entry = await store.get('idem-1')
    expect(entry?.status).toBe('COMPLETED')
    expect(entry?.result).toEqual(resultado)

    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(0)
  })

  // --- idempotência: chave COMPLETED (mesma chave, mesmo payload) → duplicado ---
  it('deve retornar resultado cacheado com duplicado true para mesma chave de idempotência', async () => {
    const primeiro = await useCase.cadastrar(entradaBase({ idempotencyKey: 'idem-shared' }))
    const segundo = await useCase.cadastrar(entradaBase({ idempotencyKey: 'idem-shared' }))

    expect(segundo.duplicado).toBe(true)
    expect(segundo.resultado).toBe(primeiro.resultado)
    expect(segundo.documentoId).toBe(primeiro.documentoId)
    expect(segundo.processadoEm).toBe(primeiro.processadoEm)

    // Não deve enfileirar novamente na fila de revisão
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(0)
  })

  // --- idempotência: chave PENDING (existing mas não COMPLETED) → reprocessa ---
  it('deve reprocessar quando entrada está PENDING (não é COMPLETED)', async () => {
    await store.markProcessing('idem-pendente', 'hash', 'resumo')

    const resultado = await useCase.cadastrar(
      entradaBase({ idempotencyKey: 'idem-pendente', sinalRisco: 'SEM_RISCO' })
    )

    expect(resultado.duplicado).toBe(false)
    expect(resultado.resultado).toBe('APROVADO')

    const entry = await store.get('idem-pendente')
    expect(entry?.status).toBe('COMPLETED')
  })

  // --- documento inválido → RECUSADO ---
  it('deve recusar quando documento é inválido (número vazio)', async () => {
    const resultado = await useCase.cadastrar(
      entradaBase({ idempotencyKey: 'idem-invalido', numero: '' })
    )

    expect(resultado.resultado).toBe('RECUSADO')
    expect(resultado.duplicado).toBe(false)
    expect(resultado.motivo).toContain('Número do documento é obrigatório')
    expect(resultado.reviewId).toBeUndefined()
  })

  // --- sinal RISCO_ALTO + documento válido → RECUSADO (sem revisão) ---
  it('deve recusar quando sinal de risco é RISCO_ALTO e documento válido', async () => {
    const resultado = await useCase.cadastrar(
      entradaBase({ idempotencyKey: 'idem-risco', sinalRisco: 'RISCO_ALTO' })
    )

    expect(resultado.resultado).toBe('RECUSADO')
    expect(resultado.duplicado).toBe(false)
    expect(resultado.reviewId).toBeUndefined()
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(0)
  })

  // --- sinal DIVERGENCIA_CADASTRAL + documento válido → REVISAO_MANUAL (fila) ---
  it('deve encaminhar para revisão manual quando sinal é DIVERGENCIA_CADASTRAL', async () => {
    const resultado = await useCase.cadastrar(
      entradaBase({ idempotencyKey: 'idem-divergencia', sinalRisco: 'DIVERGENCIA_CADASTRAL' })
    )

    expect(resultado.resultado).toBe('REVISAO_MANUAL')
    expect(resultado.duplicado).toBe(false)
    expect(resultado.reviewId).toBeDefined()
    expect(resultado.reviewId).toMatch(/^review-/)

    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(1)

    const entry = await store.get('idem-divergencia')
    expect(entry?.status).toBe('COMPLETED')
    expect(entry?.result).toEqual(resultado)
  })

  // --- reenvio de revisão manual com mesma chave não duplica fila nem decisão ---
  it('deve não duplicar fila nem decisão ao reenviar revisão manual com mesma chave', async () => {
    const primeiro = await useCase.cadastrar(
      entradaBase({ idempotencyKey: 'idem-fila', sinalRisco: 'DIVERGENCIA_CADASTRAL' })
    )
    const tamanhoDepoisPrimeiro = await queue.tamanho()
    expect(tamanhoDepoisPrimeiro).toBe(1)

    const segundo = await useCase.cadastrar(
      entradaBase({ idempotencyKey: 'idem-fila', sinalRisco: 'DIVERGENCIA_CADASTRAL' })
    )

    expect(segundo.duplicado).toBe(true)
    expect(segundo.resultado).toBe('REVISAO_MANUAL')
    expect(segundo.reviewId).toBe(primeiro.reviewId)

    const tamanhoDepoisSegundo = await queue.tamanho()
    expect(tamanhoDepoisSegundo).toBe(1) // não duplicou entrada na fila
  })
})
