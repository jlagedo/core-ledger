Transforme a especificação anexa em uma versão otimizada para implementação por LLM.

## Princípios da Transformação

1. **Remover código de implementação** — não inclua código completo de componentes, classes ou estilos
2. **Manter apenas interfaces/modelos** — inclua só a estrutura de dados necessária para entender o contrato
3. **Converter requisitos em tabelas** — regras de negócio, mapeamentos e condições devem ser tabelas
4. **Extrair casos de teste sem código** — liste apenas os cenários, não a implementação dos testes
5. **Adicionar diagrama estrutural** — use ASCII para mostrar a estrutura visual quando aplicável
6. **Incluir checklist de validação** — lista de verificação que deve ser confirmada antes de concluir

## Estrutura Esperada

A especificação transformada DEVE seguir esta estrutura:

### 1. Requisitos Obrigatórios (TOPO)
Tabela com requisitos técnicos não-negociáveis (localização, padrões, tecnologias).

### 2. Modelo de Dados
Apenas interfaces/types necessários. Sem implementação.

### 3. Regras de Negócio
Tabelas com:
- Mapeamentos (input → output)
- Condições (se X então Y)
- Validações (campo, regra, mensagem de erro)

### 4. Estrutura Visual (se aplicável)
Diagrama ASCII mostrando layout/estrutura do componente.

### 5. Estilo Visual (se aplicável)
Descrição textual do estilo, sem código CSS/SCSS completo.

### 6. Testes Requeridos
Lista de casos de teste agrupados por categoria. Sem código.

### 7. Referências
Links para arquivos do projeto que servem como padrão.

### 8. Checklist de Validação (FINAL)
Lista de checkbox com cada item que deve ser verificado antes de concluir.

## Regras de Transformação

| Original | Transformar em |
|----------|----------------|
| Código completo de componente | Tabela de requisitos + referência a padrões |
| CSS/SCSS completo | Descrição textual + variáveis necessárias |
| Testes implementados | Lista de casos por categoria |
| Texto explicativo longo | Tabela ou lista concisa |
| Requisitos em prosa | Tabela com colunas claras |
| Valores hardcoded | Tabela de mapeamento |

## Formatação

- Use tabelas Markdown para regras e mapeamentos
- Use listas checkbox para o checklist final
- Use blocos de código apenas para interfaces/modelos
- Use ASCII art para diagramas estruturais
- Máximo ~150 linhas no documento final

## Exemplo de Transformação

### ANTES (ruim):
```typescript
@Component({
  template: `
    @if (status === 'active') {
      <span class="badge badge--success">Ativo</span>
    }
    @if (status === 'inactive') {
      <span class="badge badge--danger">Inativo</span>
    }
  `
})
```

### DEPOIS (bom):
| `status` | Badge | Classe CSS |
|----------|-------|------------|
| `active` | "Ativo" | `badge--success` |
| `inactive` | "Inativo" | `badge--danger` |

---

Agora transforme a especificação a seguir:

[COLAR ESPECIFICAÇÃO AQUI]