//
// infrastructure/fake-queue.test.ts
// Testes unitários para fila de revisão simulada — cobertura 100%.
//
import { describe, it, expect } from 'vitest'
import { FakeReviewQueue } from './fake-queue'

describe('FakeReviewQueue', () => {
  let queue: FakeReviewQueue

  beforeEach(() => {
    queue = new FakeReviewQueue()
  })

  it('deve enfileirar um registro', async () => {
    const id = await queue.enfileirar({
      id: '',
      documentoId: 'doc-001',
      tipoDocumento: 'cpf',
      numeroDocumento: '123.456.789-00',
      prioridade: 'MEDIO' as const,
      sinalRisco: 'DIVERGENCIA_CADASTRAL',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    expect(id).toBeDefined()
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(1)
  })

  it('deve pickup o registro de maior prioridade primeiro', async () => {
    // Enfileirar com prioridades diferentes
    await queue.enfileirar({
      id: '',
      documentoId: 'doc-1',
      tipoDocumento: 'cpf',
      numeroDocumento: '111.111.111-11',
      prioridade: 'BAIXO' as const,
      sinalRisco: 'SEM_RISCO',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    await queue.enfileirar({
      id: '',
      documentoId: 'doc-2',
      tipoDocumento: 'cnpj',
      numeroDocumento: '22.222.222/2222-22',
      prioridade: 'ALTO' as const,
      sinalRisco: 'RISCO_ALTO',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    await queue.enfileirar({
      id: '',
      documentoId: 'doc-3',
      tipoDocumento: 'rg',
      numeroDocumento: '33.333.333-3',
      prioridade: 'MEDIO' as const,
      sinalRisco: 'DIVERGENCIA_CADASTRAL',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    // Pickup deve retornar ALTO primeiro, depois MEDIO, depois BAIXO
    const primeiro = await queue.pickup()
    expect(primeiro).not.toBeNull()
    expect(primeiro?.prioridade).toBe('ALTO')

    const segundo = await queue.pickup()
    expect(segundo).not.toBeNull()
    expect(segundo?.prioridade).toBe('MEDIO')

    const terceiro = await queue.pickup()
    expect(terceiro).not.toBeNull()
    expect(terceiro?.prioridade).toBe('BAIXO')

    const vazio = await queue.pickup()
    expect(vazio).toBeNull()
  })

  it('deve decidir um registro e mover para histórico', async () => {
    await queue.enfileirar({
      id: '',
      documentoId: 'doc-001',
      tipoDocumento: 'cpf',
      numeroDocumento: '123.456.789-00',
      prioridade: 'MEDIO' as const,
      sinalRisco: 'DIVERGENCIA_CADASTRAL',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    await queue.decidir('review-1', 'APROVAR' as const, 'Análise favorável', 'analista-teste')

    const hist = await queue.historico()
    expect(hist.length).toBe(1)
    expect(hist[0].decisao).toBe('APROVAR')
    expect(hist[0].analista).toBe('analista-teste')

    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(0)
  })

  it('deve registrar histórico completo', async () => {
    await queue.enfileirar({
      id: '',
      documentoId: 'doc-1',
      tipoDocumento: 'cpf',
      numeroDocumento: '111.111.111-11',
      prioridade: 'BAIXO' as const,
      sinalRisco: 'SEM_RISCO',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    await queue.enfileirar({
      id: '',
      documentoId: 'doc-2',
      tipoDocumento: 'cnpj',
      numeroDocumento: '22.222.222/2222-22',
      prioridade: 'ALTO' as const,
      sinalRisco: 'RISCO_ALTO',
      status: 'FILA' as const,
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })

    // Pickup o de alta prioridade
    await queue.pickup()

    // Decidir
    await queue.decidir('review-2', 'RECUSAR' as const, 'Risco muito alto', 'analista-1')

    const hist = await queue.historico()
    expect(hist.length).toBe(1)
    expect(hist[0].decisao).toBe('RECUSAR')
    expect(hist[0].analista).toBe('analista-1')

    // A fila agora deve ter tamanho 1 (o de baixa prioridade restante)
    const tamanho = await queue.tamanho()
    expect(tamanho).toBe(1)
  })
})