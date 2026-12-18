# Onboarding Antifraude — Demo

Demo educacional de onboarding antifraude com **dados fictícios**, criada para estudar verificação de documentos simulados, sinais de risco e revisão manual sem coletar dados de pessoas reais.

## Objetivo

Demonstrar um fluxo de cadastro simulado que combina validações automáticas, birô fictício e fila de revisão, com idempotência e desenho para escala.

## Escopo

- Documento: validação de formato e consistência de documentos fictícios.
- Birô simulado: respostas sintéticas de risco, sem consulta externa real.
- Fila: revisão manual simulada para casos intermediários.
- Idempotência: reenvios não duplicam cadastros nem decisões.
- Escala: processamento assíncrono, limites e métricas da demo.
- Posts: notas técnicas sobre antifraude e experiência de cadastro.

## Fora de escopo

- Documentos, selfies, biometria ou dados pessoais reais.
- Consulta a birôs, bases públicas ou serviços de identidade reais.
- Abertura de contas ou decisão sobre pessoas reais.

## Dados

Todos os nomes, documentos, endereços, dispositivos e sinais usados neste repositório são fictícios e servem apenas para fins de estudo e portfólio.

## Simulação local (importante)

Este é um **demo educacional com dados fictícios**. Não há banco de dados real, não há consulta a birôs de crédito ou bases públicas, não há decisão sobre pessoas reais e os números de desempenho (tempo total e itens por segundo) são medidos em memória, localmente — **não constituem promessa de produção**.

## Escala — Issue #5

A issue #5 demonstra, por meio de simulação local, que o fluxo de onboarding suporta volume sem:

- **duplicar cadastro**: reenvios com a mesma chave de idempotência retornam o resultado cacheado (`duplicado: true`) e não criam novo registro nem nova decisão;
- **perder decisão**: cada cadastro recebe exatamente um resultado final (aprovado, recusado, revisão manual ou duplicado/idempotente);
- **misturar prioridade**: a fila de revisão manual respeita prioridade (ALTO > MEDIO > BAIXO) e mantém a ordem de chegada dentro da mesma prioridade, mesmo com volume.

O teste de escala (`infrastructure/onboarding-demo.test.ts`) processa um lote grande de cadastros fictícios (documentos válidos, inválidos, duplicados e sinais sintéticos de risco), exibe a contagem final por resultado, reenvia parte do lote com as mesmas chaves de idempotência, verifica a prioridade da fila com volume e mede o tempo total e itens por segundo.

## Como acompanhar

As issues organizam o trabalho por tema, com objetivo, escopo, fora de escopo e critérios de aceite.
