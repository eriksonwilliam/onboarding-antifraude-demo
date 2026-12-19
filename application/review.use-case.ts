//
// application/review.use-case.ts
// Caso de uso: revisão manual de cadastros intermediários.
// Usa injeção de dependência da porta, não conhece a implementação.
// Suporta idempotência: mesma chave com mesmo payload não duplica efeito.
//
import { ReviewQueuePort } from './review.port'
import { ReviewDecision, ReviewPriority, ReviewRecord } from '../domain/review-queue'
import { IdempotencyStorePort } from './idempotency.port'
import { DEFAULT_TTL_MS } from '../domain/idempotency'
import { FakeReviewQueue } from '../infrastructure/fake-queue'
import { FakeIdempotencyStore } from '../infrastructure/fake-idempotency-store'

export class ReviewUseCase {
  private queue: ReviewQueuePort
  private idempotencyStore: IdempotencyStorePort
  private maxWaitMs: number

  constructor(
    queue: ReviewQueuePort = new FakeReviewQueue(),
    idempotencyStore: IdempotencyStorePort = new FakeIdempotencyStore(),
    maxWaitMs = 1000
  ) {
    this.queue = queue
    this.idempotencyStore = idempotencyStore
    this.maxWaitMs = maxWaitMs
  }

  private hashPayload(payload: unknown): string {
    const str = JSON.stringify(payload)
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    return hash.toString()
  }

  private summarizePayload(operation: string, payload: unknown): string {
    return `${operation}:${JSON.stringify(payload)}`
  }

  private async waitWhilePending(key: string, maxWaitMs = 5000): Promise<void> {
    const start = Date.now()
    while (Date.now() - start < maxWaitMs) {
      const entry = await this.idempotencyStore.get(key)
      if (!entry || entry.status === 'COMPLETED') return
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    throw new Error('Timeout esperando processamento')
  }

  async enfileirar(documentoId: string, tipoDocumento: string, numeroDocumento: string, prioridade: ReviewPriority, sinalRisco: string, idempotencyKey?: string): Promise<string> {
    const payload = { documentoId, tipoDocumento, numeroDocumento, prioridade, sinalRisco }
    const payloadHash = this.hashPayload(payload)
    const payloadSummary = this.summarizePayload('enfileirar', payload)

    if (idempotencyKey) {
      const existing = await this.idempotencyStore.get(idempotencyKey)
      if (existing) {
        if (existing.status === 'PENDING') {
          await this.waitWhilePending(idempotencyKey, this.maxWaitMs)
          const completed = await this.idempotencyStore.get(idempotencyKey)
          if (completed) return completed.result as string
          throw new Error('Timeout esperando processamento')
        }
        if (existing.payloadHash === payloadHash) {
          return existing.result as string
        }
        throw new Error(`CONFLICT: chave de idempotência '${idempotencyKey}' já usada com payload diferente`)
      }
      await this.idempotencyStore.markProcessing(idempotencyKey, payloadHash, payloadSummary, DEFAULT_TTL_MS)
    }

    const record: ReviewRecord = {
      id: '',
      documentoId,
      tipoDocumento,
      numeroDocumento,
      prioridade,
      sinalRisco,
      status: 'FILA',
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    }
    const result = await this.queue.enfileirar(record)

    if (idempotencyKey) {
      await this.idempotencyStore.markCompleted(idempotencyKey, result)
    }

    return result
  }

  async pickup(): Promise<{ record: ReviewRecord | null; mensagem: string }> {
    const record = await this.queue.pickup()
    if (!record) {
      return { record: null, mensagem: 'Nenhum registro na fila' }
    }
    return { record, mensagem: 'Registro pegado da fila - analise agora' }
  }

  async decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string, idempotencyKey?: string): Promise<{ sucesso: boolean; mensagem: string }> {
    const payload = { id, decisao, justificativa, analista }
    const payloadHash = this.hashPayload(payload)
    const payloadSummary = this.summarizePayload('decidir', payload)

    if (idempotencyKey) {
      const existing = await this.idempotencyStore.get(idempotencyKey)
      if (existing) {
        if (existing.status === 'PENDING') {
          await this.waitWhilePending(idempotencyKey, this.maxWaitMs)
          const completed = await this.idempotencyStore.get(idempotencyKey)
          if (completed) return completed.result as { sucesso: boolean; mensagem: string }
          throw new Error('Timeout esperando processamento')
        }
        if (existing.payloadHash === payloadHash) {
          return existing.result as { sucesso: boolean; mensagem: string }
        }
        throw new Error(`CONFLICT: chave de idempotência '${idempotencyKey}' já usada com payload diferente`)
      }
      await this.idempotencyStore.markProcessing(idempotencyKey, payloadHash, payloadSummary, DEFAULT_TTL_MS)
    }

    await this.queue.decidir(id, decisao, justificativa, analista)
    const result = { sucesso: true, mensagem: 'Decisão registrada com sucesso' }

    if (idempotencyKey) {
      await this.idempotencyStore.markCompleted(idempotencyKey, result)
    }

    return result
  }

  async historico(): Promise<ReviewRecord[]> {
    return await this.queue.historico()
  }

  async tamanho(): Promise<number> {
    return await this.queue.tamanho()
  }
}
