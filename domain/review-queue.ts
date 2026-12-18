//
// domain/review-queue.ts
// Regras de negócio puras — domínio isolado, sem framework, sem I/O.
//
export type ReviewDecision = 'APROVAR' | 'RECUSAR' | 'NOVA_INFO'

export type ReviewPriority = 'BAIXO' | 'MEDIO' | 'ALTO'

export interface ReviewRecord {
  id: string
  documentoId: string
  tipoDocumento: string
  numeroDocumento: string
  prioridade: ReviewPriority
  sinalRisco: string
  status: 'FILA' | 'EM_ANALISE' | 'DECIDIDO'
  criadoEm: string
  atualizadoEm: string
  decididoEm?: string
  justificativa?: string
  analista?: string
  decisao?: ReviewDecision
}