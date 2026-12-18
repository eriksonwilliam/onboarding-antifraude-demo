//
// application/review.use-case.ts
// Caso de uso: revisão manual de casos intermediários.
//
// Dependência injetada: ReviewQueuePort (interface).
// Sem chamadas diretas a infraestrutura, banco, filas ou LLM.
//
import { ReviewDecision, ReviewPriority, ReviewRecord } from '../domain/review-queue'
import { ReviewQueuePort } from '../application/review.port'

export class ReviewUseCase {
  private queue: ReviewQueuePort

  constructor(queue: ReviewQueuePort = new (await import('../infrastructure/fake-queue')).FakeReviewQueue()) {
    this.queue = queue
  }

  async enfileirar(record: Omit<ReviewRecord, 'id' | 'status' | 'criadoEm' | 'atualizadoEm'>): Promise<string> {
    return this.queue.enfileirar(record)
  }

  async pickup(): Promise<ReviewRecord | null> {
    return this.queue.pickup()
  }

  async decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<void> {
    return this.queue.decidir(id, decisao, justificativa, analista)
  }

  async historico(): Promise<ReviewRecord[]> {
    return this.queue.historico()
  }

  async tamanho(): Promise<number> {
    return this.queue.tamanho()
  }
}