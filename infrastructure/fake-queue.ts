//
// infrastructure/fake-queue.ts
// Adapter simulado: fila de revisão manual fictícia.
// Implementa a porta ReviewQueuePort sem conexão real.
// FIFO com prioridade por risco — decidível apenas para testes.
//
import { ReviewDecision, ReviewPriority, ReviewRecord, ReviewQueuePort } from '../application/review.port'

export class FakeReviewQueue implements ReviewQueuePort {
  private fila: ReviewRecord[] = []
  private _historico: ReviewRecord[] = []
  private _picking: ReviewRecord[] = []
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
      this._picking.push(record)  // Track picked-up record
    }
    return record || null
  }

  async decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<void> {
    // Verificar se o registro está em _picking (pickup já chamado, ainda não decidido)
    const pickingIndex = this._picking.findIndex((r) => r.id === id)
    if (pickingIndex >= 0) {
      const record = this._picking[pickingIndex]
      record.status = 'DECIDIDO'
      record.decisao = decisao
      record.justificativa = justificativa
      record.analista = analista
      record.atualizadoEm = new Date().toISOString()
      // Mover para histórico (ou atualizar se já existir)
      const histIndex = this._historico.findIndex((r) => r.id === id)
      if (histIndex >= 0) {
        this._historico[histIndex].decisao = decisao
        this._historico[histIndex].justificativa = justificativa
        this._historico[histIndex].analista = analista
        this._historico[histIndex].atualizadoEm = new Date().toISOString()
      } else {
        this._historico.push(record)
      }
      this._picking.splice(pickingIndex, 1)
    } else {
      // Verificar se o registro está em fila (status FILA, pickup ainda não chamado)
      const filaIndex = this.fila.findIndex((r) => r.id === id)
      if (filaIndex >= 0) {
        const record = this.fila[filaIndex]
        record.status = 'DECIDIDO'
        record.decisao = decisao
        record.justificativa = justificativa
        record.analista = analista
        record.atualizadoEm = new Date().toISOString()
        // Mover para histórico
        this._historico.push(record)
        this.fila.splice(filaIndex, 1)
      } else {
        // Buscar no histórico se já estava decidido
        const histIndex = this._historico.findIndex((r) => r.id === id)
        if (histIndex >= 0) {
          this._historico[histIndex].decisao = decisao
          this._historico[histIndex].justificativa = justificativa
          this._historico[histIndex].analista = analista
          this._historico[histIndex].atualizadoEm = new Date().toISOString()
        }
        // Se não encontrado em nenhuma das duas, o registro já estava decidido — nada a fazer
      }
    }
  }

  async historico(): Promise<ReviewRecord[]> {
    return this._historico
  }

  async tamanho(): Promise<number> {
    return this.fila.length
  }
}