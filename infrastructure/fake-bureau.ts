//
// infrastructure/fake-bureau.ts
// Adapter simulado: birô fictício que nunca faz chamadas externas.
// Retorna sinais determinísticos baseados em cenários pré-definidos.
//
import { ConsultBureauPort, RiskSignal } from '../application/consult-bureau.port'

export class FakeBureau implements ConsultBureauPort {
  private consultas: Map<string, { signal: RiskSignal; latenciaMs: number }> = new Map()

  constructor() {
    // Cenários fictícios determinísticos
    this.consultas.set('cpf-123.456.789-00', { signal: 'SEM_RISCO', latenciaMs: 42 })
    this.consultas.set('cnpj-12.345.678/0001-99', { signal: 'SEM_RISCO', latenciaMs: 58 })
    this.consultas.set('rg-12.345.678-9', { signal: 'DIVERGENCIA_CADASTRAL', latenciaMs: 33 })
    this.consultas.set('passaporte-123456789', { signal: 'RISCO_ALTO', latenciaMs: 67 })
  }

  async consultar(tipo: string, numero: string): Promise<{ signal: RiskSignal; latenciaMs: number }> {
    const key = tipo + '-' + numero
    const cached = this.consultas.get(key)

    if (cached) {
      return cached
    }

    // Default: risco alto para desconhecido
    return { signal: 'RISCO_ALTO', latenciaMs: 100 }
  }
}