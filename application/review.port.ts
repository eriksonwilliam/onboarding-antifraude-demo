//
// application/review.port.ts
// Portas (interfaces) definindo os contratos entre aplicação e infraestrutura.
//
// Todas as dependências externas ficam atrás destas portas.
// O domínio não conhece a camada de fora.
//
import { ReviewDecision, ReviewPriority, ReviewRecord } from '../domain/review-queue'

export interface ReviewQueuePort {
  enfileirar(record: Omit<ReviewRecord, 'id' | 'status' | 'criadoEm' | 'atualizadoEm'>): Promise<string>
  pickup(): Promise<ReviewRecord | null>
  decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<void>
  historico(): Promise<ReviewRecord[]>
  tamanho(): Promise<number>
}