# Documento válido não é identidade confiável

## Problema
Uma validação de formato de documento (CPF, CNPJ, RG, passaporte) apenas confirma que o dado segue a máscara esperada. Não prova que o documento pertence à pessoa que está se cadastrando, nem que ele é autêntico perante um órgão emissor. Em um fluxo de onboarding antifraude, tratar um documento "válido" como se fosse uma identidade confiável é um falso positivo de segurança: o cadastro passa na validação automática, mas o risco de fraude de identidade continua alto.

## Decisão
A demo separa duas camadas: validação de formato do documento e sinal de risco do birô simulado. O documento é validado por regras puras (tipo, número, data de emissão). O sinal de risco (sem risco, divergência cadastral, risco alto) vem de um birô fictício, determinístico e sem chamada externa real. Quando o documento é válido mas o sinal é divergência cadastral, o resultado é revisão manual, não aprovação automática. Quando o sinal é risco alto, o cadastro é recusado mesmo com documento válido.

## Trade-off
- **Aprovar todo documento válido:** simples, mas ignora o risco de identidade roubada ou sintética.
- **Exigir revisão manual para todo cadastro:** seguro, mas não escala e cria atrito para usuários legítimos.
- **Escolha da demo:** validação leve + sinal de risco + revisão manual apenas nos casos intermediários. Isso equilibra atrito e segurança, mas depende da qualidade do sinal sintético, que não reflete um birô real.

## O que a demo prova
- Que um documento pode passar na validação de formato e ainda não ser aprovado automaticamente (`classificarResultado` em `domain/onboarding.ts`).
- Que sinais de risco determinísticos geram decisões diferentes (aprovado, recusado, revisão manual) com base no mesmo documento válido.
- Que a revisão manual é um ponto de controle para casos que a automação não pode decidir com confiança.

## O que a demo não prova
- Que o sinal de risco sintético prediz fraude no mundo real (não consulta birô, base pública ou documento verdadeiro).
- Que a revisão manual detecta fraude de identidade (não há selfie, biometria ou validação documental contra emissor).
- Qualquer número de desempenho ou taxa de detecção de produção (todos os dados são fictícios e medidos em memória local).

## Arquivos e testes correspondentes
- `domain/document.ts` — validação de formato de documento fictício.
- `domain/document.test.ts` — testes de validação (100% cobertura).
- `domain/onboarding.ts` — classificação de resultado com sinal de risco.
- `domain/onboarding.test.ts` — testes de classificação.
- `domain/risk-signal.ts` e `domain/risk-signal.test.ts` — tipos de sinal de risco.
- `application/onboarding.use-case.ts` — orquestração validação + classificação + fila.
- `application/onboarding.use-case.test.ts` — testes de caso de uso (100% cobertura).
- `infrastructure/fake-bureau.ts` — birô simulado sem chamada externa.

Vinculado à issue #6 do onboarding-antifraude-demo.
