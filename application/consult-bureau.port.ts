//
// application/consult-bureau.port.ts
// Porta (interface) para consulta de birô.
// O domínio depende apenas desta interface — a implementação fica na infraestrutura.
//
export type RiskSignal = 'SEM_RISCO' | 'DIVERGENCIA_CADASTRAL' | 'RISCO_ALTO'

export interface ConsultBureauPort {
  consultar(tipo: string, numero: string): Promise<{ signal: RiskSignal; latenciaMs: number }>
}