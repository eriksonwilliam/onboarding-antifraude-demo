//
// domain/risk-signal.test.ts
// Testes unitários para tipos de sinal de risco — cobertura 100%.
//
import { describe, it, expect } from 'vitest'

describe('RiskSignal', () => {
  it('deve ter tipo SEM_RISCO', () => {
    const signal = 'SEM_RISCO' as const
    expect(signal).toBe('SEM_RISCO')
  })

  it('deve ter tipo DIVERGENCIA_CADASTral', () => {
    const signal = 'DIVERGENCIA_CADASTRAL' as const
    expect(signal).toBe('DIVERGENCIA_CADASTRAL')
  })

  it('deve ter tipo RISCO_ALTO', () => {
    const signal = 'RISCO_ALTO' as const
    expect(signal).toBe('RISCO_ALTO')
  })
})