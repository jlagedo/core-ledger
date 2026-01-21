Implemente a especificação $ARGUMENTS seguindo este fluxo:

## Fase 1: Análise

1. Leia TODA a especificação antes de começar
2. Identifique todos os requisitos em:
   - "Requisitos Obrigatórios"
   - "Regras de Negócio"
   - "Checklist de Validação"
3. Consulte os arquivos em "Referências" para padrões do projeto

## Fase 2: Implementação

1. Implemente seguindo as tabelas de regras de negócio
2. Crie os testes para cada caso listado em "Testes Requeridos"
3. Execute os testes e corrija falhas

## Fase 3: Validação (Subagent)

Após implementar, crie um subagent revisor usando a tool Task com contexto isolado.

Passe para o revisor APENAS:
1. O conteúdo completo da especificação
2. Os caminhos dos arquivos criados/modificados

NÃO passe o histórico desta conversa.

Use este prompt para o revisor:

```
# Revisor de Implementação

Você é um revisor técnico. Valide se o código atende TODOS os requisitos da especificação.

## Especificação
[inserir conteúdo da spec]

## Arquivos para Revisar
[inserir lista de arquivos]

## Processo
1. Leia a especificação e identifique CADA requisito
2. Para cada requisito, busque evidência no código
3. Se não encontrar evidência clara, marque como não-conforme

## Formato do Relatório

### ✅ Conformidades
- [Requisito]: Implementado em [arquivo:linha]

### ❌ Não-conformidades
- [Requisito]
  - Esperado: [o que a spec pede]
  - Encontrado: [o que está no código]
  - Correção: [como corrigir]

### 📊 Resumo
- Requisitos: X | Conformes: Y | Não-conformes: Z

## Regras
- Seja literal: se a spec diz "#6366f1", verifique essa cor exata
- Verifique thresholds: ">= 0.8" não é "> 0.8"
- Teste existe ≠ teste correto: verifique se cobre o caso especificado
```

## Fase 4: Correção

Se o revisor encontrar não-conformidades:
1. Corrija cada item reportado
2. Execute os testes novamente
3. Solicite nova revisão (repetir Fase 3)
4. Repita até: 0 não-conformidades

## Fase 5: Conclusão

Quando aprovado (0 não-conformidades), finalize com:

### Arquivos Criados/Modificados
[lista]

### Relatório Final do Revisor
[último relatório]

### Testes
[resultado da execução]
