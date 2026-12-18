//
// infrastructure/onboarding-demo.test.ts
// Testes dos helpers de demo de escala — cobertura 100%.
// Inclui a execução completa da demo (lote, contagem, reenvio sem duplicar,
// prioridade da fila com volume, tempo total e itens/segundo).
//
import { describe, it, expect, beforeEach } from 'vitest'
import {
  gerarLote,
  processarLote,
  contarPorResultado,
  medirExecucao,
  verificarNaoDuplicacao,
  verificarPrioridadeEFilaVolume,
  executarDemo,
  resumirDemo,
  type DemoRelatorio,
  type GerarLoteOpcoes,
  type RegistroResultado,
} from './onboarding-demo'
import { OnboardingUseCase } from '../application/onboarding.use-case'
import { FakeReviewQueue } from './fake-queue'
import { FakeIdempotencyStore } from './fake-idempotency-store'

describe('gerarLote', () => {
  it('deve gerar lote com mistura de válidos, inválidos, sinais sintéticos e chaves duplicadas', () => {
    const lote = gerarLote({ qtd: 6 })

    expect(lote.length).toBe(6)
    // i=3 → documento inválido (número vazio); i=0 → válido
    expect(lote[0].documento.numero).not.toBe('')
    expect(lote[3].documento.numero).toBe('')
    // ciclo de sinais: SEM_RISCO, DIVERGENCIA_CADASTRAL, RISCO_ALTO, SEM_RISCO, ...
    expect(lote[0].sinalRisco).toBe('SEM_RISCO')
    expect(lote[1].sinalRisco).toBe('DIVERGENCIA_CADASTRAL')
    expect(lote[2].sinalRisco).toBe('RISCO_ALTO')
    expect(lote[3].sinalRisco).toBe('SEM_RISCO')
    // chaves duplicadas: i=5 reutiliza cadastro-0; i=1 usa chave própria
    expect(lote[5].idempotencyKey).toBe('cadastro-0')
    expect(lote[1].idempotencyKey).toBe('cadastro-1')
    expect(lote[0].idempotencyKey).toBe('cadastro-0')
  })

  it('deve gerar lote vazio quando qtd é zero', () => {
    expect(gerarLote({ qtd: 0 })).toEqual([])
  })
})

describe('processarLote', () => {
  let store: FakeIdempotencyStore
  let queue: FakeReviewQueue
  let useCase: OnboardingUseCase

  beforeEach(() => {
    store = new FakeIdempotencyStore()
    queue = new FakeReviewQueue()
    useCase = new OnboardingUseCase(store, queue)
  })

  it('deve processar todas as entradas do lote e retornar um resultado por entrada', async () => {
    const lote = [
      { idempotencyKey: 'e-1', documento: { tipo: 'cpf', numero: '123.456.789-00' }, sinalRisco: 'SEM_RISCO' },
      { idempotencyKey: 'e-2', documento: { tipo: 'cpf', numero: '123.456.789-00' }, sinalRisco: 'DIVERGENCIA_CADASTRAL' },
      { idempotencyKey: 'e-3', documento: { tipo: 'cpf', numero: '' }, sinalRisco: 'RISCO_ALTO' },
    ]
    const resultados = await processarLote(lote, useCase)

    expect(resultados.length).toBe(3)
    expect(resultados[0].resultado).toBe('APROVADO')
    expect(resultados[1].resultado).toBe('REVISAO_MANUAL')
    expect(resultados[2].resultado).toBe('RECUSADO')
  })
})

describe('contarPorResultado', () => {
  it('deve contar resultados por tipo, incluindo primeira ocorrência (??) e repetidas', () => {
    const resultados: RegistroResultado[] = [
      { idempotencyKey: 'a', documentoId: 'd1', numeroDocumento: 'n1', resultado: 'APROVADO', duplicado: false, processadoEm: 't' },
      { idempotencyKey: 'b', documentoId: 'd2', numeroDocumento: 'n2', resultado: 'APROVADO', duplicado: false, processadoEm: 't' },
      { idempotencyKey: 'c', documentoId: 'd3', numeroDocumento: 'n3', resultado: 'RECUSADO', duplicado: false, processadoEm: 't' },
      { idempotencyKey: 'd', documentoId: 'd4', numeroDocumento: 'n4', resultado: 'RECUSADO', duplicado: true, processadoEm: 't' },
    ]
    const contagem = contarPorResultado(resultados)

    expect(contagem.APROVADO).toBe(2)
    expect(contagem.RECUSADO).toBe(1) // duplicado=true conta como DUPLICADO, não como RECUSADO
    expect(contagem.REVISAO_MANUAL).toBe(0)
    expect(contagem.DUPLICADO).toBe(1)
    expect(contagem.APROVADO + contagem.RECUSADO + contagem.REVISAO_MANUAL + contagem.DUPLICADO).toBe(4)
  })
})

describe('medirExecucao', () => {
  it('deve medir tempo e itens por segundo quando qtdItens > 0', async () => {
    const { metrica, resultado } = await medirExecucao(() => 'ok', 10)

    expect(resultado).toBe('ok')
    expect(metrica.qtdItens).toBe(10)
    expect(metrica.tempoMs).toBeGreaterThanOrEqual(0)
    expect(metrica.itensPorSegundo).toBeGreaterThan(0)
  })

  it('deve retornar itens por segundo zero quando qtdItens é zero', async () => {
    const { metrica } = await medirExecucao(() => 'ok', 0)

    expect(metrica.qtdItens).toBe(0)
    expect(metrica.itensPorSegundo).toBe(0)
  })

  it('deve suportar função que retorna promessa', async () => {
    const { metrica } = await medirExecucao(async () => 'promise', 4)

    expect(metrica.qtdItens).toBe(4)
    expect(metrica.itensPorSegundo).toBeGreaterThan(0)
  })
})

describe('verificarNaoDuplicacao', () => {
  it('deve retornar naoDuplicou true quando todos do segundo lote são duplicados', () => {
    const primeira = [
      { idempotencyKey: 'k1', documentoId: 'd1', numeroDocumento: 'n1', resultado: 'APROVADO', duplicado: false, processadoEm: 't' },
    ]
    const segunda = [
      { idempotencyKey: 'k1', documentoId: 'd1', numeroDocumento: 'n1', resultado: 'APROVADO', duplicado: true, processadoEm: 't' },
      { idempotencyKey: 'k1', documentoId: 'd1', numeroDocumento: 'n1', resultado: 'APROVADO', duplicado: true, processadoEm: 't' },
    ]
    const verificacao = verificarNaoDuplicacao(primeira, segunda)

    expect(verificacao.totalPrimeira).toBe(1)
    expect(verificacao.totalSegunda).toBe(2)
    expect(verificacao.duplicados).toBe(2)
    expect(verificacao.naoDuplicou).toBe(true)
  })

  it('deve retornar naoDuplicou false quando nem todos são duplicados', () => {
    const primeira = [
      { idempotencyKey: 'k1', documentoId: 'd1', numeroDocumento: 'n1', resultado: 'APROVADO', duplicado: false, processadoEm: 't' },
    ]
    const segunda = [
      { idempotencyKey: 'k1', documentoId: 'd1', numeroDocumento: 'n1', resultado: 'APROVADO', duplicado: true, processadoEm: 't' },
      { idempotencyKey: 'k2', documentoId: 'd2', numeroDocumento: 'n2', resultado: 'RECUSADO', duplicado: false, processadoEm: 't' },
    ]
    const verificacao = verificarNaoDuplicacao(primeira, segunda)

    expect(verificacao.duplicados).toBe(1)
    expect(verificacao.naoDuplicou).toBe(false)
  })
})

describe('verificarPrioridadeEFilaVolume', () => {
  it('deve respeitar prioridade ALTO > MEDIO > BAIXo e ordem de chegada dentro da mesma prioridade com volume', async () => {
    const fila = await verificarPrioridadeEFilaVolume(10, 10, 10)

    expect(fila.nAlto).toBe(10)
    expect(fila.nMedio).toBe(10)
    expect(fila.nBaixo).toBe(10)
    expect(fila.ordem.length).toBe(30)
    expect(fila.ordem).toEqual(fila.ordemEsperada)
    expect(fila.prioridadeRespeitada).toBe(true)
    expect(fila.mesmaPrioridadeOrdemPreservada).toBe(true)
  })

  it('deve funcionar com quantidade zero de alguma prioridade', async () => {
    const fila = await verificarPrioridadeEFilaVolume(0, 0, 3)

    expect(fila.ordem.length).toBe(3)
    expect(fila.prioridadeRespeitada).toBe(true)
    expect(fila.mesmaPrioridadeOrdemPreservada).toBe(true)
  })
})

describe('executarDemo (demo completa de escala)', () => {
  it('deve processar lote, contar resultados, reenviar sem duplicar, priorizar fila e medir tempo', async () => {
    const opcoes: GerarLoteOpcoes = { qtd: 20 }
    const relatorio = await executarDemo(opcoes)

    expect(relatorio.qtdLote).toBe(20)
    // Contagem esperada para qtd=20 (determinística):
    // APROVADO=5, RECUSADO=8, REVISAO_MANUAL=4, DUPLICADO=3
    expect(relatorio.contagem.APROVADO).toBe(5)
    expect(relatorio.contagem.RECUSADO).toBe(8)
    expect(relatorio.contagem.REVISAO_MANUAL).toBe(4)
    expect(relatorio.contagem.DUPLICADO).toBe(3)
    expect(
      relatorio.contagem.APROVADO +
        relatorio.contagem.RECUSADO +
        relatorio.contagem.REVISAO_MANUAL +
        relatorio.contagem.DUPLICADO
    ).toBe(20)

    // Métrica de desempenho (simulação local, não promessa de produção)
    expect(relatorio.metrica.qtdItens).toBe(20)
    expect(relatorio.metrica.tempoMs).toBeGreaterThanOrEqual(0)
    expect(relatorio.metrica.itensPorSegundo).toBeGreaterThanOrEqual(0)

    // Reenvio de parte do lote com mesmas chaves → não duplica
    expect(relatorio.reenvio.naoDuplicou).toBe(true)
    expect(relatorio.reenvio.duplicados).toBe(relatorio.reenvio.totalSegunda)

    // Fila mantém prioridade e ordem de chegada com volume
    expect(relatorio.fila.prioridadeRespeitada).toBe(true)
    expect(relatorio.fila.mesmaPrioridadeOrdemPreservada).toBe(true)

    // Imprime métricas visíveis na execução dos testes
    // eslint-disable-next-line no-console
    console.log(resumirDemo(relatorio))
  })
})

describe('resumirDemo', () => {
  it('deve produzir resumo com as principais informações da demo', () => {
    const relatorio: DemoRelatorio = {
      qtdLote: 5,
      contagem: { APROVADO: 2, RECUSADO: 2, REVISAO_MANUAL: 0, DUPLICADO: 1 },
      metrica: { tempoMs: 10, itensPorSegundo: 500, qtdItens: 5 },
      reenvio: { totalPrimeira: 5, totalSegunda: 2, duplicados: 2, naoDuplicou: true },
      fila: {
        nAlto: 2,
        nMedio: 2,
        nBaixo: 2,
        ordem: [],
        ordemEsperada: [],
        prioridadeRespeitada: true,
        mesmaPrioridadeOrdemPreservada: true,
      },
    }
    const resumo = resumirDemo(relatorio)

    expect(resumo).toContain('Demo de escala')
    expect(resumo).toContain('aprovado=2')
    expect(resumo).toContain('recusado=2')
    expect(resumo).toContain('revisão manual=0')
    expect(resumo).toContain('duplicado/idempotente=1')
    expect(resumo).toContain('Itens/segundo')
    expect(resumo).toContain('não duplica: true')
    expect(resumo).toContain('sem banco real, sem bureau real e sem número de produção')
  })
})

interface DemoRelatorioStub {
  qtdLote: number
  contagem: Record<ResultadoOnboarding, number>
  metrica: { tempoMs: number; itensPorSegundo: number; qtdItens: number }
  reenvio: { totalPrimeira: number; totalSegunda: number; duplicados: number; naoDuplicou: boolean }
  fila: {
    nAlto: number
    nMedio: number
    nBaixo: number
    ordem: string[]
    ordemEsperada: string[]
    prioridadeRespeitada: boolean
    mesmaPrioridadeOrdemPreservada: boolean
  }
}
