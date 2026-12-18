//
// application/review.use-case.ts
// Caso de uso: revisão manual de cadastros intermediários.
// Usa injeção de dependência da porta, não conhece a implementação.
//
import { ReviewQueuePort, ReviewDecision, ReviewPriority, ReviewRecord } from '../review.port'

export class ReviewUseCase {
  private queue: ReviewQueuePort

  constructor(queue: ReviewQueuePort = new (await import('../infrastructure/fake-queue')).FakeReviewQueue()) {
    this.queue = queue
  }

  async enfileirar(documentoId: string, tipoDocumento: string, numeroDocumento: string, prioridade: ReviewPriority, sinalRisco: string): Promise<string> {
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
    return this.queue.enfileirar(record)
  }

  async pickup(): Promise<{ record: ReviewRecord | null; mensagem: string }> {
    const record = await this.queue.pickup()
    if (!record) {
      return { record: null, mensagem: 'Nenhum registro na fila' }
    }
    return { record, mensagem: 'Registro pegado da fila - analise agora' }
  }

  async decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<{ sucesso: boolean; mensagem: string }> {
    await this.queue.decidir(id, decisao, justificativa, analista)
    return { sucesso: true, mensagem: 'Decisão registrada com sucesso' }
  }

  async historico(): Promise<ReviewRecord[]> {
    return await this.queue.historico()
  }

  async tamanho(): Promise<number> {
    return await this.queue.tamanho()
  }
}