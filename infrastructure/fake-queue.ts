//
// infrastructure/fake-queue.ts
// Adapter simulado: fila de revisão manual fictícia.
// Implementa a porta ReviewQueuePort sem conexão real.
// FIFO com prioridade por risco — decidível apenas para testes.
//
import { ReviewDecision, ReviewPriority, ReviewRecord, ReviewQueuePort } from '../application/review.port'

export class FakeReviewQueue implements ReviewQueuePort {
  private fila: ReviewRecord[] = []
  private historico: ReviewRecord[] = []
  private proximoId = 1

  async enfileirar(record: ReviewRecord): Promise<string> {
    const id = `review-${this.proximoId++}`
    const registo: ReviewRecord = {
      ...record,
      id,
      status: 'FILA',
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    }
    this.fila.push(registo)
    return id
  }

  async pickup(): Promise<ReviewRecord | null> {
    if (this.fila.length === 0) return null

    // Ordenar por prioridade (ALTO > MEDIO > BAIXO) e depois FIFO
    const prioridadeOrdem: Record<ReviewPriority, number> = { ALTO: 0, MEDIO: 1, BAIXO: 2 }
    this.fila.sort((a, b) => {
      const pa = prioridadeOrdem[a.prioridade] ?? 9
      const pb = prioridadeOrdem[b.prioridade] ?? 9
      if (pa !== pb) return pa - pb
      return 0 // mantém ordem original quando mesma prioridade
    })

    const record = this.fila.shift()
    if (record) {
      record.status = 'EM_ANALISE'
      record.atualizadoEm = new Date().toISOString()
    }
    return record || null
  }

  async decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<void> {
    const index = this.fila.findIndex((r) => r.id === id)
    if (index >= 0) {
      this.fila[index].status = 'DECIDIDO'
      this.fila[index].decisao = decisao
      this.fila[index].justificativa = justificativa
      this.fila[index].analista = analista
      this.fila[index].atualizadoEm = new Date().toISOString()
      // Mover para historico
      const deciso = this.fila.splice(index, 1)[0]
      this.historico.push(decisao)
    } else {
      // Buscar no histórico se já estava decidido
      const histIndex = this.historico.findIndex((r) => r.id === id)
      if (histIndex >= 0) {
        this.historico[histIndex].decisao = decisao
        this.historico[histIndex].justificativa = justificativa
        this.historico[histIndex].analista = analista
        this.historico[histIndex].atualizadoEm = new Date().toISOString()
      }
    }
  }

  async historico(): Promise<ReviewRecord[]> {
    return this.historico
  }

  async tamanho(): Promise<number> {
    return this.fila.length
  }
}