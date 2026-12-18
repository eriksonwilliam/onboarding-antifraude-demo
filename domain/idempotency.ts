//
// domain/idempotency.ts
// Regras de negócio puras — idempotência de operações.
// Tipos e constantes para detecção de requisições duplicadas.
// Nenhuma dependência externa, tudo é determinístico.
//
export type IdempotencyKey = string

export type IdempotencyStatus = 'PENDING' | 'COMPLETED'

export interface IdempotencyEntry {
  key: IdempotencyKey
  payloadHash: string
  payloadSummary: string
  status: IdempotencyStatus
  result: unknown
  createdAt: string
  expiresAt: string
  ttlMs: number
}

export const DEFAULT_TTL_MS = 5 * 60 * 1000
