//
// application/review.use-case.test.ts
// Testes unitários para caso de uso de revisão com idempotência — cobertura 100%.
//
import { describe, it, expect, beforeEach } from 'vitest'
import { ReviewUseCase } from './review.use-case'
import { FakeReviewQueue } from '../infrastructure/fake-queue'
import { FakeIdempotencyStore } from '../infrastructure/fake-idempotency-store'

describe('ReviewUseCase com idempotência', () => {
  let queue: FakeReviewQueue
  let idempotencyStore: FakeIdempotencyStore
  let useCase: ReviewUseCase

  beforeEach(() => {
    queue = new FakeReviewQueue()
    idempotencyStore = new FakeIdempotencyStore()
    useCase = new ReviewUseCase(queue, idempotencyStore, 200)
  })

  function enfileirarRecord() {
    return {
      id: '',
      documentoId: 'doc-1',
      tipoDocumento: 'cpf',
      numeroDocumento: '123.456.789-00',
      prioridade: 'MEDIO' as const,
      sinalRisco: 'DIVERGENCIA_CADASTRAL',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    }
  }

  // === enfileirar sem idempotência ===

  it('deve enfileirar sem chave de idempotência', async () => {
    const id = await useCase.enfileirar('doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL')
    expect(id).toBeDefined()
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(1)
  })

  // === enfileirar com idempotência — primeira chamada ===

  it('deve enfileirar com chave de idempotência (primeira chamada)', async () => {
    const id1 = await useCase.enfileirar('doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-1')
    expect(id1).toBeDefined()
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(1)
    const entry = await idempotencyStore.get('idem-1')
    expect(entry?.status).toBe('COMPLETED')
    expect(entry?.payloadSummary).toContain('enfileirar')
    expect(entry?.payloadHash).toBeDefined()
    expect(entry?.result).toBe(id1)
  })

  // === enfileirar com idempotência — mesma chave, mesmo payload → retorna cache ===

  it('deve retornar resultado original para mesma chave e mesmo payload (sem duplicar)', async () => {
    const id1 = await useCase.enfileirar('doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-1')
    const id2 = await useCase.enfileirar('doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-1')
    expect(id2).toBe(id1)
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(1)
  })

  // === enfileirar com idempotência — mesma chave, payload diferente → CONFLICT ===

  it('deve lançar CONFLICT para mesma chave com payload diferente', async () => {
    await useCase.enfileirar('doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-1')
    await expect(
      useCase.enfileirar('doc-2', 'cnpj', '22.222.222/2222-22', 'ALTO', 'RISCO_ALTO', 'idem-1')
    ).rejects.toThrow(/CONFLICT/)
  })

  // === decidir sem idempotência ===

  it('deve decidir sem chave de idempotência', async () => {
    await queue.enfileirar(enfileirarRecord())
    const result = await useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1')
    expect(result.sucesso).toBe(true)
    expect(result.mensagem).toBe('Decisão registrada com sucesso')
  })

  // === decidir com idempotência — primeira chamada ===

  it('deve decidir com chave de idempotência (primeira chamada)', async () => {
    await queue.enfileirar(enfileirarRecord())
    const result1 = await useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-1')
    expect(result1.sucesso).toBe(true)
    const entry = await idempotencyStore.get('idem-decidir-1')
    expect(entry?.status).toBe('COMPLETED')
    expect(entry?.payloadSummary).toContain('decidir')
    expect(entry?.payloadHash).toBeDefined()
    expect(entry?.result).toEqual(result1)
  })

  // === decidir com idempotência — mesma chave, mesmo payload → retorna cache ===

  it('deve retornar resultado original para mesma chave de decisão e mesmo payload', async () => {
    await queue.enfileirar(enfileirarRecord())
    const result1 = await useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-1')
    const result2 = await useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-1')
    expect(result2).toEqual(result1)
    expect(result2.sucesso).toBe(true)
  })

  // === decidir com idempotência — mesma chave, payload diferente → CONFLICT ===

  it('deve lançar CONFLICT para mesma chave de decisão com payload diferente', async () => {
    await queue.enfileirar(enfileirarRecord())
    await useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-1')
    await expect(
      useCase.decidir('review-1', 'RECUSAR', 'Risco alto', 'analista-2', 'idem-decidir-1')
    ).rejects.toThrow(/CONFLICT/)
  })

  // === PENDING — aguarda enquanto processa ===

  it('deve aguardar quando chave está PENDING e retornar resultado após conclusão', async () => {
    await idempotencyStore.markProcessing('idem-pending', 'hash', 'resumo')

    const promise = useCase.enfileirar(
      'doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-pending'
    )

    setTimeout(() => {
      idempotencyStore.markCompleted('idem-pending', 'review-pending-result')
    }, 50)

    const result = await promise
    expect(result).toBe('review-pending-result')

    // Não deve ter chamado a fila (efeito externo não duplicado)
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(0)
  })

  it('deve lançar timeout quando entrada PENDING é removida durante espera (enfileirar)', async () => {
    await idempotencyStore.markProcessing('idem-race', 'hash', 'resumo')

    const promise = useCase.enfileirar(
      'doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-race'
    )

    setTimeout(() => {
      ;(idempotencyStore as any).store.delete('idem-race')
    }, 50)

    await expect(promise).rejects.toThrow(/Timeout/)
  })

  it('deve lançar timeout quando chave permanece PENDING além do limite (enfileirar)', async () => {
    await idempotencyStore.markProcessing('idem-timeout', 'hash', 'resumo')

    await expect(
      useCase.enfileirar('doc-1', 'cpf', '123.456.789-00', 'MEDIO', 'DIVERGENCIA_CADASTRAL', 'idem-timeout')
    ).rejects.toThrow(/Timeout esperando processamento/)
  })

  it('deve aguardar quando chave de decisão está PENDING e retornar resultado após conclusão', async () => {
    await queue.enfileirar(enfileirarRecord())
    await idempotencyStore.markProcessing('idem-decidir-pending', 'hash', 'resumo')

    const promise = useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-pending')

    setTimeout(() => {
      idempotencyStore.markCompleted('idem-decidir-pending', { sucesso: true, mensagem: 'Decisão registrada com sucesso' })
    }, 50)

    const result = await promise
    expect(result.sucesso).toBe(true)
  })

  it('deve lançar timeout quando entrada PENDING é removida durante espera (decidir)', async () => {
    await queue.enfileirar(enfileirarRecord())
    await idempotencyStore.markProcessing('idem-decidir-race', 'hash', 'resumo')

    const promise = useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-race')

    setTimeout(() => {
      ;(idempotencyStore as any).store.delete('idem-decidir-race')
    }, 50)

    await expect(promise).rejects.toThrow(/Timeout/)
  })

  it('deve lançar timeout quando chave permanece PENDING além do limite (decidir)', async () => {
    await queue.enfileirar(enfileirarRecord())
    await idempotencyStore.markProcessing('idem-decidir-timeout', 'hash', 'resumo')

    await expect(
      useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1', 'idem-decidir-timeout')
    ).rejects.toThrow(/Timeout esperando processamento/)
  })

  // === pickup, historico, tamanho (sem idempotência) ===

  it('deve fazer pickup', async () => {
    await queue.enfileirar(enfileirarRecord())
    const result = await useCase.pickup()
    expect(result.record).not.toBeNull()
    expect(result.mensagem).toContain('analise agora')
  })

  it('deve retornar null quando fila vazia no pickup', async () => {
    const result = await useCase.pickup()
    expect(result.record).toBeNull()
    expect(result.mensagem).toBe('Nenhum registro na fila')
  })

  it('deve consultar histórico', async () => {
    await queue.enfileirar(enfileirarRecord())
    await useCase.decidir('review-1', 'APROVAR', 'OK', 'analista-1')
    const hist = await useCase.historico()
    expect(hist.length).toBe(1)
  })

  it('deve consultar tamanho da fila', async () => {
    await queue.enfileirar(enfileirarRecord())
    const tamanho = await useCase.tamanho()
    expect(tamanho).toBe(1)
  })
})
