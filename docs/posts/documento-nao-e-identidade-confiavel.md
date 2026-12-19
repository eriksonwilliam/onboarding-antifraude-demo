# Documento válido não é identidade confiável: validação, sinais sintéticos e revisão manual

## Problema

O onboarding aceita documentos com formato válido (CPF com máscara, número no padrão), mas isso não garante que a identidade seja confiável. Um CPF bem formatado pode pertencer a uma pessoa inexistente, fictícia ou fraudulenta. O domínio atual classifica apenas como `RECUSADO` documentos inválidos estruturalmente, mas não trata sinais sintéticos de risco que indicam possível fraude mesmo com documento "válido".

## Decisão

Separar dois conceitos:
1. **Validação de formato** — verifica se o documento obedece ao padrão esperado (ex: CPF tem 11 dígitos, números de conta têm o formato correto). Isso já é feito por `validarDocumento` no domínio.
2. **Sinais sintéticos de risco** — o caso de uso recebe um `sinalRisco` do bureau/outer system que indica padrões de fraude conhecidos (DIVERGENCIA_CADASTRAL, RISCO_ALTO). Esses sinais são avaliados independentemente da validade formal do documento.

A decisão de classificação final é composta:
- Documento inválido estruturalmente → `RECUSADO`
- Documento válido + sinal RISCO_ALTO → `RECUSADO`
- Documento válido + sinal DIVERGENCIA_CADASTRAL → `REVISAO_MANUAL`
- Documento válido + sinal SEM_RISCO → `APROVADO`

## Trade-off

| Aspecto | Ganho | Custo |
|---------|-------|-------|
| Distinção entre "válido" e "confiável" | Evita aceitar documentos fraudulentos com formato correto | Necessidade de bureau/outer system fornecer sinais de risco |
| Complexidade de decisão | Classe de decisão clara e determinística no domínio | Mais granularidade nos sinais de entrada |

A granularidade adicional melhora a segurança, mas depende de externalidade (o bureau fornecer o sinal de risco). Se o bureau não enviar sinal, cai no caso default `SEM_RISCO` → `APROVADO` para documentos válidos.

## O que a demo prova

O `executarDemo` no `infrastructure/onboarding-demo.ts` demonstra que:
- Com `sinalRisco: DIVERGENCIA_CADASTRAL` e documento válido → resultado `REVISAO_MANUAL`
- Com `sinalRisco: RISCO_ALTO` e documento válido → resultado `RECUSADO`
- Contagem determinística para lote de 20: APROVADO=5, RECUSADO=8, REVISAO_MANUAL=4, DUPLICADO=3

Os testes em `infrastructure/onboarding-demo.test.ts` validam a execução completa da demo, incluindo a classificação por risco e a contagem de resultados.

## O que ela não prova

- O comportamento real com bureau externo com falha ou latência alta
- Se a ausência de sinal de risco deve implicar liberação automática ou revisão adicional
- Integração com bureau real (a demo usa sinais sintéticos em memória)

## Links para arquivos e testes

- [`infrastructure/onboarding-demo.ts`] — funções `gerarLote`, `executarDemo`, `resumirDemo`
- [`domain/onboarding.ts`] — regra `classificarResultado`
- [`infrastructure/onboarding-demo.test.ts`] — teste completo da demo (20 cadastros)
- [`application/onboarding.use-case.ts`] — caso de uso que orquestra validação + risco + fila