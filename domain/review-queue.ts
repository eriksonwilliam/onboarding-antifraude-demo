//
// domain/review-queue.ts
// Regras de negócio puras — fila de revisão manual.
// Tipos de decisão e lógica de priorização.
// Nenhuma dependência externa, tudo é determinístico.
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
  decisao?: ReviewDecision
  justificativa?: string
  analista?: string
  tempoEsperaMs?: number
  criadoEm: string
  atualizadoEm: string
}