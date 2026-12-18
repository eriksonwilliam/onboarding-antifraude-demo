//
// domain/document.test.ts
// Testes unitários para validação de documento — cobertura 100% linha + branch.
//
import { validarDocumento } from './document'

describe('validarDocumento', () => {
  const agora = new Date('2024-01-15T10:00:00Z')

  // --- Caminho feliz (happy path) ---
  it('deve retornar documento válido quando todos os dados são corretos', () => {
    const result = validarDocumento({
      tipo: 'cpf',
      numero: '123.456.789-00',
    }, () => agora)

    expect(result.valido).toBe(true)
    expect(result.motivoErros).toBeUndefined()
    expect(result.tipo).toBe('cpf')
    expect(result.numero).toBe('123.456.789-00')
    expect(result.id).toBe('cpf-123.456.789-00')
  })

  it('deve retornar documento válido com data de emissão no passado', () => {
    const result = validarDocumento({
      tipo: 'rg',
      numero: '12.345.678-9',
      dataEmissao: '2023-06-15',
    }, () => agora)

    expect(result.valido).toBe(true)
    expect(result.motivoErros).toBeUndefined()
  })

  // --- Branch: tipo inválido ---
  it('deve retornar erros quando tipo é inválido', () => {
    const result = validarDocumento({
      tipo: 'invalid',
      numero: '123',
    }, () => agora)

    expect(result.valido).toBe(false)
    expect(result.motivoErros).toEqual(['Tipo de documento inválido'])
  })

  // --- Branch: número faltando ---
  it('deve retornar erros quando número está vazio', () => {
    const result = validarDocumento({
      tipo: 'cpf',
      numero: '',
    }, () => agora)

    expect(result.valido).toBe(false)
    expect(result.motivoErros).toEqual(['Número do documento é obrigatório'])
  })

  // --- Branch: data inválida ---
  it('deve retornar erros quando data de emissão é inválida', () => {
    const result = validarDocumento({
      tipo: 'cpf',
      numero: '123',
      dataEmissao: 'data-inválida',
    }, () => agora)

    expect(result.valido).toBe(false)
    expect(result.motivoErros).toEqual(['Data de emissão inválida'])
  })

  // --- Branch: data no futuro ---
  it('deve retornar erros quando data de emissão é no futuro', () => {
    const result = validarDocumento({
      tipo: 'cpf',
      numero: '123',
      dataEmissao: '2099-01-15',
    }, () => agora)

    expect(result.valido).toBe(false)
    expect(result.motivoErros).toEqual(['Data de emissão não pode ser no futuro'])
  })

  // --- Branch: tipo passaporte ---
  it('deve validar passaporte corretamente', () => {
    const result = validarDocumento({
      tipo: 'passaporte',
      numero: '123456789',
    }, () => agora)

    expect(result.valido).toBe(true)
    expect(result.tipo).toBe('passaporte')
  })

  // --- Branch: usa default de agora ---
  it('deve usar data atual quando agora não é fornecido', () => {
    const result = validarDocumento({
      tipo: 'cpf',
      numero: '123.456.789-00',
    })

    expect(result.valido).toBe(true)
    expect(result.tipo).toBe('cpf')
  })

  // --- Branch: data de emissão no futuro (com default agora) ---
  it('deve rejeitar data no futuro mesmo com default de agora', () => {
    // Isso não é possível já que o default é agora, mas testamos o caminho
    const result = validarDocumento({
      tipo: 'cpf',
      numero: '123.456.789-00',
      dataEmissao: '2099-01-15',
    })

    expect(result.valido).toBe(false)
    expect(result.motivoErros).toEqual(['Data de emissão não pode ser no futuro'])
  })

  // --- Branch: tipo cnpj ---
  it('deve validar cnpj corretamente', () => {
    const result = validarDocumento({
      tipo: 'cnpj',
      numero: '12.345.678/0001-99',
    }, () => agora)

    expect(result.valido).toBe(true)
    expect(result.tipo).toBe('cnpj')
  })
})