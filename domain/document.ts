//
// domain/document.ts
// Regras de negócio puras — nenhuma dependência externa.
// Validação de formato e consistência de documentos fictícios.
//

export type Documento = {
  id: string
  tipo: 'cpf' | 'cnpj' | 'rg' | 'passaporte'
  numero: string
  emissor?: string
  dataEmissao?: string
  valido: boolean
  motivoErros?: string[]
}

// Função pura: valida um documento fictício
// Retorna o documento com status de validade e possíveis erros
export function validarDocumento(
  dados: {
    tipo: Documento['tipo']
    numero: string
    emissor?: string
    dataEmissao?: string
  },
  agora: () => Date = () => new Date()
): Documento {
  const erros: string[] = []

  // Validar tipo
  if (!['cpf', 'cnpj', 'rg', 'passaporte'].includes(dados.tipo)) {
    erros.push('Tipo de documento inválido')
  }

  // Validar número (formato simplificado para demo)
  if (!dados.numero) {
    erros.push('Número do documento é obrigatório')
  }

  // Validar data de emissão se fornecida
  if (dados.dataEmissao) {
    const data = new Date(dados.dataEmissao)
    if (isNaN(data.getTime())) {
      erros.push('Data de emissão inválida')
    } else if (data > agora()) {
      erros.push('Data de emissão não pode ser no futuro')
    }
  }

  return {
    id: dados.tipo + '-' + dados.numero,
    tipo: dados.tipo,
    numero: dados.numero,
    emissor: dados.emissor,
    dataEmissao: dados.dataEmissao,
    valido: erros.length === 0,
    motivoErros: erros.length > 0 ? erros : undefined,
  }
}