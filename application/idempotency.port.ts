//
// application/idempotency.port.ts
// Porta (interface) para armazenamento de idempotência.
// O caso de uso depende apenas desta interface — a implementação fica na infraestrutura.
//
import { IdempotencyEntry } from '../domain/idempotency'

export interface IdempotencyStorePort {
  get(key: string): Promise<IdempotencyEntry | null>
  set(key: string, entry: IdempotencyEntry): Promise<void>
  markProcessing(key: string, payloadHash: string, payloadSummary: string, ttlMs?: number): Promise<void>
  markCompleted(key: string, result: unknown): Promise<void>
  cleanupExpired(): Promise<number>
}
