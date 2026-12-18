//
// application/onboarding.use-case.ts
// Caso de uso: cadastro de onboarding com idempotência.
// Orquestra validação de documento, classificação de risco, fila de revisão
// e armazenamento de idempotência. Não conhece infraestrutura concreta — usa portas.
//
import { validarDocumento } from '../domain/document'
import {
  classificarResultado,
  hashString,
  type RegistroEntrada,
  type RegistroResultado,
  type ResultadoOnboarding,
} from '../domain/onboarding'
import { IdempotencyStorePort } from './idempotency.port'
import { ReviewQueuePort } from './review.port'

export class OnboardingUseCase {
  private idempotencyStore: IdempotencyStorePort
  private reviewQueue: ReviewQueuePort

  constructor(idempotencyStore: IdempotencyStorePort, reviewQueue: ReviewQueuePort) {
    this.idempotencyStore = idempotencyStore
    this.reviewQueue = reviewQueue
  }

  async cadastrar(entrada: RegistroEntrada): Promise<RegistroResultado> {
    const existente = await this.idempotencyStore.get(entrada.idempotencyKey)
    if (existente?.status === 'COMPLETED') {
      return { ...(existente.result as RegistroResultado), duplicado: true } as RegistroResultado
    }

    const payloadSummary = `cadastrar:${entrada.idempotencyKey}:${entrada.documento.numero}:${entrada.sinalRisco}`
    await this.idempotencyStore.markProcessing(
      entrada.idempotencyKey,
      hashString(payloadSummary),
      payloadSummary
    )

    const documento = validarDocumento(entrada.documento)
    const resultado: ResultadoOnboarding = classificarResultado(documento.valido, entrada.sinalRisco)

    let reviewId: string | undefined
    if (resultado === 'REVISAO_MANUAL') {
      reviewId = await this.reviewQueue.enfileirar({
        documentoId: documento.id,
        tipoDocumento: entrada.documento.tipo,
        numeroDocumento: entrada.documento.numero,
        prioridade: 'MEDIO',
        sinalRisco: entrada.sinalRisco,
        status: 'FILA',
        criadoEm: new Date().toISOString(),
        atualizadoEm: new Date().toISOString(),
      })
    }

    const registro: RegistroResultado = {
      idempotencyKey: entrada.idempotencyKey,
      documentoId: documento.id,
      numeroDocumento: entrada.documento.numero,
      resultado,
      motivo: documento.valido ? undefined : documento.motivoErros?.join('; '),
      reviewId,
      duplicado: false,
      processadoEm: new Date().toISOString(),
    }

    await this.idempotencyStore.markCompleted(entrada.idempotencyKey, registro)
    return registro
  }
}
