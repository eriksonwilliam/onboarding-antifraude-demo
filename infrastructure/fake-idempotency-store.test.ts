//
// infrastructure/fake-idempotency-store.test.ts
// Testes unitários para armazenamento de idempotência simulado — cobertura 100%.
//
import { describe, it, expect, beforeEach } from 'vitest'
import { FakeIdempotencyStore } from './fake-idempotency-store'
import { DEFAULT_TTL_MS } from '../domain/idempotency'

function makeEntry(key: string, status: 'PENDING' | 'COMPLETED' = 'COMPLETED', expiresInMs = DEFAULT_TTL_MS, result: unknown = 'result') {
  return {
    key,
    payloadHash: 'hash-' + key,
    payloadSummary: 'resumo-' + key,
    status,
    result,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    ttlMs: expiresInMs,
  }
}

describe('FakeIdempotencyStore', () => {
  let store: FakeIdempotencyStore

  beforeEach(() => {
    store = new FakeIdempotencyStore()
  })

  it('deve retornar null para chave inexistente', async () => {
    const result = await store.get('chave-inexistente')
    expect(result).toBeNull()
  })

  it('deve armazenar e recuperar entrada', async () => {
    await store.set('chave-1', makeEntry('chave-1'))
    const result = await store.get('chave-1')
    expect(result).not.toBeNull()
    expect(result?.key).toBe('chave-1')
    expect(result?.status).toBe('COMPLETED')
    expect(result?.result).toBe('result')
  })

  it('deve retornar null e remover entrada expirada no get', async () => {
    await store.set('chave-expirada', makeEntry('chave-expirada', 'COMPLETED', -1000))
    const result = await store.get('chave-expirada')
    expect(result).toBeNull()
  })

  it('deve marcar como processando com TTL padrão', async () => {
    await store.markProcessing('chave-1', 'hash-1', 'resumo-1')
    const entry = await store.get('chave-1')
    expect(entry).not.toBeNull()
    expect(entry?.status).toBe('PENDING')
    expect(entry?.ttlMs).toBe(DEFAULT_TTL_MS)
    expect(entry?.result).toBeNull()
  })

  it('deve marcar como processando com TTL customizado', async () => {
    await store.markProcessing('chave-1', 'hash-1', 'resumo-1', 10000)
    const entry = await store.get('chave-1')
    expect(entry?.ttlMs).toBe(10000)
  })

  it('deve marcar como concluído quando entrada existe', async () => {
    await store.markProcessing('chave-1', 'hash-1', 'resumo-1')
    await store.markCompleted('chave-1', 'review-1')
    const entry = await store.get('chave-1')
    expect(entry?.status).toBe('COMPLETED')
    expect(entry?.result).toBe('review-1')
  })

  it('deve fazer nada ao marcar concluído para chave inexistente', async () => {
    await store.markCompleted('chave-inexistente', 'review-1')
    const entry = await store.get('chave-inexistente')
    expect(entry).toBeNull()
  })

  it('deve remover entradas expiradas no cleanupExpired', async () => {
    await store.set('chave-valida', makeEntry('chave-valida'))
    await store.set('chave-expirada', makeEntry('chave-expirada', 'COMPLETED', -1000))
    const removed = await store.cleanupExpired()
    expect(removed).toBe(1)
    expect(await store.get('chave-valida')).not.toBeNull()
    expect(await store.get('chave-expirada')).toBeNull()
  })

  it('deve retornar 0 quando não há entradas expiradas', async () => {
    await store.set('chave-1', makeEntry('chave-1'))
    const removed = await store.cleanupExpired()
    expect(removed).toBe(0)
  })

  it('deve retornar 0 quando store está vazia', async () => {
    const removed = await store.cleanupExpired()
    expect(removed).toBe(0)
  })
})
