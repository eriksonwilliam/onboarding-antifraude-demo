//
// infrastructure/fake-idempotency-store.ts
// Adapter simulado: armazenamento de idempotência em memória.
// Implementa IdempotencyStorePort com TTL e lock de processamento.
// Para uso em testes e demo — não persistente.
//
import { IdempotencyEntry, DEFAULT_TTL_MS } from '../domain/idempotency'
import { IdempotencyStorePort } from '../application/idempotency.port'

export class FakeIdempotencyStore implements IdempotencyStorePort {
  private store: Map<string, IdempotencyEntry> = new Map()

  async get(key: string): Promise<IdempotencyEntry | null> {
    const entry = this.store.get(key)
    if (!entry) return null
    if (this.isExpired(entry)) {
      this.store.delete(key)
      return null
    }
    return entry
  }

  async set(key: string, entry: IdempotencyEntry): Promise<void> {
    this.store.set(key, entry)
  }

  async markProcessing(key: string, payloadHash: string, payloadSummary: string, ttlMs = DEFAULT_TTL_MS): Promise<void> {
    const now = new Date().toISOString()
    const entry: IdempotencyEntry = {
      key,
      payloadHash,
      payloadSummary,
      status: 'PENDING',
      result: null,
      createdAt: now,
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
      ttlMs,
    }
    this.store.set(key, entry)
  }

  async markCompleted(key: string, result: unknown): Promise<void> {
    const entry = this.store.get(key)
    if (!entry) return
    entry.status = 'COMPLETED'
    entry.result = result
    this.store.set(key, entry)
  }

  async cleanupExpired(): Promise<number> {
    let removed = 0
    const now = Date.now()
    for (const [key, entry] of this.store.entries()) {
      if (now > Date.parse(entry.expiresAt)) {
        this.store.delete(key)
        removed++
      }
    }
    return removed
  }

  private isExpired(entry: IdempotencyEntry): boolean {
    return Date.now() > Date.parse(entry.expiresAt)
  }
}
