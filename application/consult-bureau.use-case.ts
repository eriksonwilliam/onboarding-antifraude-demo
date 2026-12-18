//
// application/consult-bureau.use-case.ts
// Caso de uso: consulta de birô simulado.
// Usa injeção de dependência da porta, não conhece a implementação.
//
import { ConsultBureauPort, RiskSignal } from '../consult-bureau.port'
import { FakeBureau } from '../infrastructure/fake-bureau'

export class ConsultBureauUseCase {
  private bureau: ConsultBureauPort

  constructor(bureau: ConsultBureauPort = new FakeBureau()) {
    this.bureau = bureau
  }

  async executar(tipo: string, numero: string): Promise<{
    signal: RiskSignal
    latenciaMs: number
    sucesso: boolean
  }> {
    const result = await this.bureau.consultar(tipo, numero)
    return {
      signal: result.signal,
      latenciaMs: result.latenciaMs,
      sucesso: true,
    }
  }
}