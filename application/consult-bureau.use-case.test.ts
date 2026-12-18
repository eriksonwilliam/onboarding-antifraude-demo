//
// application/consult-bureau.use-case.test.ts
// Testes unitários para caso de uso de consulta de birô — cobertura 100%.
//
import { describe, it, expect } from 'vitest'
import { ConsultBureauUseCase } from './consult-bureau.use-case'
import { FakeBureau } from '../infrastructure/fake-bureau'

describe('ConsultBureauUseCase', () => {
  it('deve consultar birô e retornar sinal SEM_RISCO', async () => {
    const bureau = new FakeBureau()
    const useCase = new ConsultBureauUseCase(bureau)
    const result = await useCase.executar('cpf', '123.456.789-00')

    expect(result.signal).toBe('SEM_RISCO')
    expect(result.latenciaMs).toBe(42)
    expect(result.sucesso).toBe(true)
  })

  it('deve consultar birô e retornar sinal DIVERGENCIA_CADASTRAL', async () => {
    const bureau = new FakeBureau()
    const useCase = new ConsultBureauUseCase(bureau)
    const result = await useCase.executar('rg', '12.345.678-9')

    expect(result.signal).toBe('DIVERGENCIA_CADASTRAL')
    expect(result.latenciaMs).toBe(33)
    expect(result.sucesso).toBe(true)
  })

  it('deve consultar birô e retornar sinal RISCO_ALTO', async () => {
    const bureau = new FakeBureau()
    const useCase = new ConsultBureauUseCase(bureau)
    const result = await useCase.executar('passaporte', '123456789')

    expect(result.signal).toBe('RISCO_ALTO')
    expect(result.latenciaMs).toBe(67)
    expect(result.sucesso).toBe(true)
  })

  it('deve retornar RISCO_ALTO para consulta desconhecida', async () => {
    const bureau = new FakeBureau()
    const useCase = new ConsultBureauUseCase(bureau)
    const result = await useCase.executar('unknown', '999999999')

    expect(result.signal).toBe('RISCO_ALTO')
    expect(result.latenciaMs).toBe(100)
    expect(result.sucesso).toBe(true)
  })
})