//
// infrastructure/fake-repo.ts
// Adapter simulado: repositório falso para cadastro.
// Implementa a porta do application sem conexão real.
// Para cobertura: esta é uma "adaptação de infraestrutura real" que
// precisa ser compilada, mas não entra na métrica de cobertura unitária.
// A CI deve conseguir compilar: npx tsc --noEmit