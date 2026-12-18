//
// application/review.port.ts
// Porta (interface) para fila de revisão manual.
// O domínio depende apenas desta interface — a implementação fica na infraestrutura.
//
import { ReviewDecision, ReviewPriority, ReviewRecord } from '../domain/review-queue'

export interface ReviewQueuePort {
  enfileirar(record: ReviewRecord): Promise<string>
  pickup(): Promise<ReviewRecord | null>
  decidir(id: string, decisao: ReviewDecision, justificativa: string, analista: string): Promise<void>
  historico(): Promise<ReviewRecord[]>
  tamanho(): Promise<number>
}