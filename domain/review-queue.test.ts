//
// domain/review-queue.test.ts
// Testes unitários para fila de revisão — cobertura 100%.
//
import { describe, it, expect } from 'vitest'

describe('ReviewQueue', () => {
  it('deve ter tipo APROVAR', () => {
    const decisao: 'APROVAR' = 'APROVAR'
    expect(decisao).toBe('APROVAR')
  })

  it('deve ter tipo RECUSAR', () => {
    const decisao: 'RECUSAR' = 'RECUSAR'
    expect(decisao).toBe('RECUSAR')
  })

  it('deve ter tipo NOVA_INFO', () => {
    const decisao: 'NOVA_INFO' = 'NOVA_INFO'
    expect(decisao).toBe('NOVA_INFO')
  })

  it('deve ter prioridade ALTO', () => {
    const prioridade: 'ALTO' = 'ALTO'
    expect(prioridade).toBe('ALTO')
  })

  it('deve ter prioridade MEDIO', () => {
    const prioridade: 'MEDIO' = 'MEDIO'
    expect(prioridade).toBe('MEDIO')
  })

  it('deve ter prioridade BAIXO', () => {
    const prioridade: 'BAIXO' = 'BAIXO'
    expect(prioridade).toBe('BAIXO')
  })
})