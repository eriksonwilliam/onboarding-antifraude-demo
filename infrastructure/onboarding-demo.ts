//
// infrastructure/onboarding-demo.ts
// Script de demo de escala: lote grande de cadastros fictícios, contagem por
// resultado, reenvio com idempotência, prioridade da fila e medição de tempo.
// Simulação local com dados fictícios — sem banco real, sem bureau real, sem número de produção.
//
import { OnboardingUseCase } from '../application/onboarding.use-case'
import { FakeReviewQueue } from './fake-queue'
import { FakeIdempotencyStore } from './fake-idempotency-store'
import { hashString } from '../domain/onboarding'
import { type RegistroEntrada, type RegistroResultado, type ResultadoOnboarding } from '../domain/onboarding'

export interface GerarLoteOpcoes {
  qtd: number
}

export interface DemoMetrica {
  tempoMs: number
  itensPorSegundo: number
  qtdItens: number
}

export interface VerificacaoNaoDuplicacao {
  totalPrimeira: number
  totalSegunda: number
  duplicados: number
  naoDuplicou: boolean
}

export interface VerificacaoFila {
  nAlto: number
  nMedio: number
  nBaixo: number
  ordem: string[]
  ordemEsperada: string[]
  prioridadeRespeitada: boolean
  mesmaPrioridadeOrdemPreservada: boolean
}

export interface DemoRelatorio {
  qtdLote: number
  contagem: Record<ResultadoOnboarding, number>
  metrica: DemoMetrica
  reenvio: VerificacaoNaoDuplicacao
  fila: VerificacaoFila
}

// Gera um lote de cadastros fictícios com mistura de:
// - documentos válidos e inválidos (i % 4 === 3 → número vazio)
// - sinais sintéticos de risco (ciclo: SEM_RISCO, DIVERGENCIA_CADASTRAL, RISCO_ALTO, SEM_RISCO)
// - chaves de idempotência duplicadas (i > 0 e i % 5 === 0 reutilizam cadastro-0)
export function gerarLote(opcoes: GerarLoteOpcoes): RegistroEntrada[] {
  const { qtd } = opcoes
  const sinais: RegistroEntrada['sinalRisco'][] = [
    'SEM_RISCO',
    'DIVERGENCIA_CADASTRAL',
    'RISCO_ALTO',
    'SEM_RISCO',
  ]
  const lote: RegistroEntrada[] = []
  for (let i = 0; i < qtd; i++) {
    const sinal = sinais[i % sinais.length]
    const invalido = i % 4 === 3
    const numero = invalido ? '' : `123.456.789-${String(i % 100).padStart(2, '0')}`
    const idempotencyKey = i > 0 && i % 5 === 0 ? 'cadastro-0' : `cadastro-${i}`
    lote.push({
      idempotencyKey,
      documento: {
        tipo: 'cpf',
        numero,
        emissor: 'Emissor Fictício',
        dataEmissao: '2023-01-15',
      },
      sinalRisco: sinal,
    })
  }
  return lote
}

// Processa um lote de entradas pelo caso de uso de onboarding, em sequência.
export async function processarLote(
  lote: RegistroEntrada[],
  useCase: OnboardingUseCase
): Promise<RegistroResultado[]> {
  const resultados: RegistroResultado[] = []
  for (const entrada of lote) {
    resultados.push(await useCase.cadastrar(entrada))
  }
  return resultados
}

// Conta quantos resultados existem por tipo de resultado.
// Cadastros duplicados/idempotentes contam como DUPLICADO, independente do
// resultado original armazenado, de modo a atender ao requisito de contagem
// por resultado: aprovado, recusado, revisão manual e duplicado/idempotente.
export function contarPorResultado(
  resultados: RegistroResultado[]
): Record<ResultadoOnboarding, number> {
  const contagem: Record<ResultadoOnboarding, number> = {
    APROVADO: 0,
    RECUSADO: 0,
    REVISAO_MANUAL: 0,
    DUPLICADO: 0,
  }
  for (const resultado of resultados) {
    const categoria = resultado.duplicado ? 'DUPLICADO' : resultado.resultado
    contagem[categoria] += 1
  }
  return contagem
}

// Mede o tempo total de execução de `fn` e calcula itens por segundo.
// Não é uma promessa de produção: simulação local em memória.
export async function medirExecucao<T>(
  fn: () => Promise<T> | T,
  qtdItens: number
): Promise<{ metrica: DemoMetrica; resultado: T }> {
  const inicio = Date.now()
  const resultado = await fn()
  const fim = Date.now()
  const tempoMs = fim - inicio
  const itensPorSegundo = qtdItens > 0 ? (qtdItens * 1000) / tempoMs : 0
  return {
    metrica: { tempoMs, itensPorSegundo, qtdItens },
    resultado,
  }
}

// Verifica se o reenvio com as mesmas chaves de idempotência não duplicou cadastros nem decisões.
export function verificarNaoDuplicacao(
  primeira: RegistroResultado[],
  segunda: RegistroResultado[]
): VerificacaoNaoDuplicacao {
  const duplicados = segunda.filter((r) => r.duplicado === true).length
  const naoDuplicou = duplicados === segunda.length
  return {
    totalPrimeira: primeira.length,
    totalSegunda: segunda.length,
    duplicados,
    naoDuplicou,
  }
}

// Verifica que a fila de revisão mantém prioridade (ALTO > MEDIO > BAIXO) e a ordem de
// chegada dentro da mesma prioridade, mesmo com volume e enfileiramento intercalado.
export async function verificarPrioridadeEFilaVolume(
  nAlto: number,
  nMedio: number,
  nBaixo: number
): Promise<VerificacaoFila> {
  const queue = new FakeReviewQueue()
  const idsPorPrioridade: Record<'ALTO' | 'MEDIO' | 'BAIXO', string[]> = {
    ALTO: [],
    MEDIO: [],
    BAIXO: [],
  }

  let ia = 0
  let im = 0
  let ib = 0
  const total = nAlto + nMedio + nBaixo
  for (let i = 0; i < total; i++) {
    let prioridade: 'ALTO' | 'MEDIO' | 'BAIXO'
    if (ia < nAlto && (im >= nMedio || ib >= nBaixo || i % 3 === 0)) {
      prioridade = 'ALTO'
      ia++
    } else if (im < nMedio) {
      prioridade = 'MEDIO'
      im++
    } else {
      prioridade = 'BAIXO'
      ib++
    }
    const id = await queue.enfileirar({
      documentoId: `doc-${prioridade}-${prioridade === 'ALTO' ? ia : prioridade === 'MEDIO' ? im : ib}`,
      tipoDocumento: 'cpf',
      numeroDocumento: '123.456.789-00',
      prioridade,
      sinalRisco: 'DIVERGENCIA_CADASTRAL',
      status: 'FILA',
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
    })
    idsPorPrioridade[prioridade].push(id)
  }

  const ordem: string[] = []
  let record = await queue.pickup()
  while (record !== null) {
    ordem.push(record.id)
    record = await queue.pickup()
  }

  const ordemEsperada = [
    ...idsPorPrioridade.ALTO,
    ...idsPorPrioridade.MEDIO,
    ...idsPorPrioridade.BAIXO,
  ]
  const prioridadeRespeitada = ordem.join(',') === ordemEsperada.join(',')
  // Como ordemEsperada já preserva a ordem de chegada dentro de cada prioridade,
  // respeitar a ordem esperada é equivalente a preservar a ordem de chegada por prioridade.
  const mesmaPrioridadeOrdemPreservada = prioridadeRespeitada

  return {
    nAlto,
    nMedio,
    nBaixo,
    ordem,
    ordemEsperada,
    prioridadeRespeitada,
    mesmaPrioridadeOrdemPreservada,
  }
}

// Executa a demo completa de escala e retorna o relatório com métricas.
export async function executarDemo(opcoes: GerarLoteOpcoes): Promise<DemoRelatorio> {
  const { qtd } = opcoes
  const lote = gerarLote({ qtd })

  const store = new FakeIdempotencyStore()
  const queue = new FakeReviewQueue()
  const useCase = new OnboardingUseCase(store, queue)

  const { metrica, resultado: resultados } = await medirExecucao(
    () => processarLote(lote, useCase),
    qtd
  )

  const contagem = contarPorResultado(resultados)

  // Reenvia parte do lote com as mesmas chaves de idempotência (os índices duplicados do lote)
  const indicesReenvio = lote
    .map((_, i) => i)
    .filter((i) => i > 0 && i % 5 === 0)
  const reenvioEntradas = indicesReenvio.map((i) => lote[i])
  const reenvioResultados = await processarLote(reenvioEntradas, useCase)
  const reenvio = verificarNaoDuplicacao(resultados, reenvioResultados)

  const fila = await verificarPrioridadeEFilaVolume(10, 10, 10)

  return {
    qtdLote: qtd,
    contagem,
    metrica,
    reenvio,
    fila,
  }
}

// Resumo legível do relatório da demo (útil para impressão no console).
export function resumirDemo(relatorio: DemoRelatorio): string {
  const { contagem, metrica, reenvio, fila } = relatorio
  return [
    `Demo de escala — lote de ${relatorio.qtdLote} cadastros fictícios`,
    `Resultados: aprovado=${contagem.APROVADO}, recusado=${contagem.RECUSADO}, ` +
      `revisão manual=${contagem.REVISAO_MANUAL}, duplicado/idempotente=${contagem.DUPLICADO}`,
    `Tempo total: ${metrica.tempoMs} ms | Itens/segundo: ${metrica.itensPorSegundo.toFixed(2)}`,
    `Reenvio com mesmas chaves: ${reenvio.duplicados} duplicados de ${reenvio.totalSegunda} (não duplica: ${reenvio.naoDuplicou})`,
    `Fila manual — prioridade respeitada: ${fila.prioridadeRespeitada}, ordem de chegada por prioridade preservada: ${fila.mesmaPrioridadeOrdemPreservada}`,
    `Aviso: simulação local, dados fictícios, sem banco real, sem bureau real e sem número de produção.`,
  ].join('\n')
}
