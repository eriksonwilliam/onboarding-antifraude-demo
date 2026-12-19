//
// infrastructure/fake-queue.ts
// Adapter simulado: fila de revisão manual fictícia.
// Implementa a porta ReviewQueuePort sem conexão real.
// FIFO com prioridade por risco — decidível apenas para testes.
//
import { ReviewQueuePort } from "../application/review.port"
import { type ReviewDecision, type ReviewPriority, type ReviewRecord } from '../domain/review-queue'

export class FakeReviewQueue implements ReviewQueuePort {
  private fila: ReviewRecord[] = []
  private _historico: ReviewRecord[] = []
  private _emAnalise: ReviewRecord[] = []
  private proximoId = 1

  async enfileirar(record: Omit<ReviewRecord, 'id' | 'status' | 'criadoEm' | 'atualizadoEm'>): Promise<string> {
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
      this._emAnalise.push(record)
    }
    return record || null
  }

  async decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<void> {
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
      // Buscar no _emAnalise se já foi pickup e está em análise
      const emAnaliseIndex = this._emAnalise.findIndex((r) => r.id === id)
      if (emAnaliseIndex >= 0) {
        this._emAnalise[emAnaliseIndex].decisao = decisao
        this._emAnalise[emAnaliseIndex].justificativa = justificativa
        this._emAnalise[emAnaliseIndex].analista = analista
        this._emAnalise[emAnaliseIndex].atualizadoEm = new Date().toISOString()
        // Mover para histórico
        this._historico.push(this._emAnalise[emAnaliseIndex])
        this._emAnalise.splice(emAnaliseIndex, 1)
      } else {
        // Buscar no histórico se já estava decidido
        const histIndex = this._historico.findIndex((r) => r.id === id)
        if (histIndex >= 0) {
          this._historico[histIndex].decisao = decisao
          this._historico[histIndex].justificativa = justificativa
          this._historico[histIndex].analista = analista
          this._historico[histIndex].atualizadoEm = new Date().toISOString()
        }
        // Se não encontrado em nenhuma das três, o registro já estava decidido — nada a fazer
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