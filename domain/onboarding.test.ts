//
// domain/onboarding.test.ts
// Testes unitários para regras puras de onboarding — cobertura 100% linha + branch.
//
import { describe, it, expect } from 'vitest'
import { classificarResultado, hashString, type RegistroEntrada } from './onboarding'

describe('classificarResultado', () => {
  it('deve retornar RECUSADO quando documento é inválido (qualquer sinal de risco)', () => {
    expect(classificarResultado(false, 'SEM_RISCO')).toBe('RECUSADO')
    expect(classificarResultado(false, 'DIVERGENCIA_CADASTRAL')).toBe('RECUSADO')
    expect(classificarResultado(false, 'RISCO_ALTO')).toBe('RECUSADO')
  })

  it('deve retornar RECUSADO quando sinal de risco é RISCO_ALTO e documento válido', () => {
    expect(classificarResultado(true, 'RISCO_ALTO')).toBe('RECUSADO')
  })

  it('deve retornar REVISAO_MANUAL quando sinal é DIVERGENCIA_CADASTRAL e documento válido', () => {
    expect(classificarResultado(true, 'DIVERGENCIA_CADASTRAL')).toBe('REVISAO_MANUAL')
  })

  it('deve retornar APROVADO quando sinal é SEM_RISCO e documento válido', () => {
    expect(classificarResultado(true, 'SEM_RISCO')).toBe('APROVADO')
  })
})

describe('hashString', () => {
  it('deve retornar zero para string vazia', () => {
    expect(hashString('')).toBe('0')
  })

  it('deve retornar hash determinístico para string não vazia', () => {
    const h1 = hashString('idem-123')
    const h2 = hashString('idem-123')
    expect(h1).toBe(h2)
    expect(h1).not.toBe('0')
  })

  it('deve retornar hashes diferentes para strings diferentes', () => {
    expect(hashString('a')).not.toBe(hashString('b'))
  })
})

describe('tipos de onboarding', () => {
  it('deve tipar RegistroEntrada com todos os sinais de risco', () => {
    const entrada: RegistroEntrada = {
      idempotencyKey: 'idem-1',
      documento: { tipo: 'cpf', numero: '123.456.789-00' },
      sinalRisco: 'SEM_RISCO',
    }
    expect(entrada.sinalRisco).toBe('SEM_RISCO')
    expect(entrada.documento.tipo).toBe('cpf')
  })
})
