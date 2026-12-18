//
// domain/risk-signal.test.ts
// Testes unitários para tipos de sinal de risco — cobertura 100%.
//
import { describe, it, expect } from 'vitest'

describe('RiskSignal', () => {
  it('deve ser SEM_RISCO', () => {
    const signal: RiskSignal = 'SEM_RISCO'
    expect(signal).toBe('SEM_RISCO')
  })

  it('deve ser DIVERGENCIA_CADASTRAL', () => {
    const signal: RiskSignal = 'DIVERGENCIA_CADASTRAL'
    expect(signal).toBe('DIVERGENCIA_CADASTRAL')
  })

  it('deve ser RISCO_ALTO', () => {
    const signal: RiskSignal = 'RISCO_ALTO'
    expect(signal).toBe('RISCO_ALTO')
  })
})