//
// domain/risk-signal.ts
// Tipos de sinal de risco do birô — regras de negócio puras.
// Nenhuma dependência externa, tudo é determinístico.
//
export type RiskSignal = 'SEM_RISCO' | 'DIVERGENCIA_CADASTRAL' | 'RISCO_ALTO'