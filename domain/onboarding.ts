//
// domain/onboarding.ts
// Regras de negócio puras — resultado do cadastro de onboarding.
// Nenhuma dependência externa, tudo é determinístico.
//

export type ResultadoOnboarding = 'APROVADO' | 'RECUSADO' | 'REVISAO_MANUAL' | 'DUPLICADO'

export interface RegistroEntrada {
  idempotencyKey: string
  documento: {
    tipo: 'cpf' | 'cnpj' | 'rg' | 'passaporte'
    numero: string
    emissor?: string
    dataEmissao?: string
  }
  sinalRisco: 'SEM_RISCO' | 'DIVERGENCIA_CADASTRAL' | 'RISCO_ALTO'
}

export interface RegistroResultado {
  idempotencyKey: string
  documentoId: string
  numeroDocumento: string
  resultado: ResultadoOnboarding
  motivo?: string
  reviewId?: string
  duplicado: boolean
  processadoEm: string
}

// Classifica o resultado do cadastro com base na validade do documento
// e no sinal de risco do birô simulado. Puro e determinístico.
export function classificarResultado(
  documentoValido: boolean,
  sinalRisco: RegistroEntrada['sinalRisco']
): ResultadoOnboarding {
  if (!documentoValido) return 'RECUSADO'
  if (sinalRisco === 'RISCO_ALTO') return 'RECUSADO'
  if (sinalRisco === 'DIVERGENCIA_CADASTRAL') return 'REVISAO_MANUAL'
  return 'APROVADO'
}

// Hash determinístico de uma string, usado para assinar payloads de idempotência.
export function hashString(valor: string): string {
  let hash = 0
  for (let i = 0; i < valor.length; i++) {
    const char = valor.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return hash.toString()
}
