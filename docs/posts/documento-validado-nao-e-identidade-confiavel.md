# Documento válido não é identidade confiável

## Problema
Validar um documento (CPF, CNPJ, RG, passaporte) não garante que a identidade por trás dele é confiável. Um documento pode ter formato correto, número no padrão e data de emissão consistente, mas ainda assim pertencer a uma pessoa fictícia, roubada ou falsa. O onboarding que aceita apenas documento válido está aceitando um falso negativo de segurança.

## Decisão
Separar a validação de formato do documento da confiabilidade da identidade. O domínio valida o formato e consistência do documento (válido/inválido), mas o sinal de risco do birô simulado e a revisão manual complementam essa validação, indicando quando o documento, embora formato-validado, apresenta sinais de possível fraude ou inconsistência cadastral.

## Trade-off
- **A**: Validar apenas o documento → cadastro mais rápido, mas aceita documentos falsos ou de pessoas não verificadas.
- **B**: Exigir birô + revisão manual → cadastro mais seguro, mas depende de simulação e recursos humanos na fila de revisão.
- A escolha B é recomendada quando o risco cadastral é esperado (sinais de divergência), permitindo que documentos válidos avancem rapidamente quando o sinal for SEM_RISCO.

## O que a demo prova
- A função `validarDocumento` do domain retorna documento válido/inválido baseado em formato, número e data de emissão.
- A função `classificarResultado` mapeia documento válido + sinal SEM_RISCO → APROVADO, documento válido + DIVERGENCIA_CADASTRAL → REVISAO_MANUAL, documento válido + RISCO_ALTO → RECUSADO, documento inválido → RECUSADO.
- Os testes unitários cobrem todos os ramos: tipo inválido, número faltando, data inválida, data no futuro, passaporte, CNPJ, CPF, uso do default de `agora`.

## O que ela não prova
- Não demonstra validação de identidade contra bases reais (não há consulta externa).
- Não prova que um documento "válido" seja necessariamente de pessoa real ou de confiança.
- Não cobre cenário de documento falso com número no formato correto mas pertencer a outra pessoa.

## Arquivos e testes correspondentes
- `domain/document.ts`  - regra de validação de documento puro.
- `domain/document.test.ts`  - 14 testes unitários com cobertura 100% linha + branch.
- `domain/onboarding.ts`  - classificação de resultado e tipos `ResultadoOnboarding`, `RegistroEntrada`.
- `domain/onboarding.test.ts`  - testes de `classificarResultado` e `hashString`.
- `application/onboarding.use-case.test.ts`  - integração do caso de uso com idempotência e fila de revisão.
- `infrastructure/fake-bureau.ts`  - birô simulado que nunca faz chamadas externas reais.
<tool_call>