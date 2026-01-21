# Slice 05: Dica Card Component (Lean Spec)

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| **Localização** | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/dica-card/` |
| **Tipo de Componente** | Standalone |
| **Change Detection** | OnPush |
| **Signals** | Usar `input.required()` |
| **Control Flow** | `@if`, `@for` (nativo) |
| **Skill Recomendada** | `/frontend-design` |
| **Design System** | Bloomberg terminal aesthetic |
| **Acessibilidade** | Suportar `prefers-reduced-motion` |

## 2. Modelo de Dados

```typescript
// Importado de ../../models/assistente.model.ts
interface Dica {
  id: string;
  tipo: TipoDica;
  titulo: string;
  conteudo: string;
  fonte?: {
    documento: string;
    secao?: string;
    dataAtualizacao: string;
  };
  relevancia: number; // 0.0 a 1.0
}

type TipoDica = 'referencia' | 'sugestao' | 'alerta' | 'informacao';

// Configuração interna do componente
interface TypeConfig {
  icon: string;
  label: string;
  colorVar: string;
}
```

## 3. Regras de Negócio

### 3.1. Mapeamento de Tipos de Dica

| `TipoDica` | Badge Label | Ícone Bootstrap | Cor CSS Variable | Cor Hexadecimal |
|------------|-------------|-----------------|------------------|-----------------|
| `referencia` | REF | `bi-book` | `--dica-referencia` | `#6366f1` (indigo) |
| `sugestao` | SUG | `bi-lightbulb` | `--dica-sugestao` | `#14b8a6` (teal) |
| `alerta` | ALT | `bi-exclamation-triangle` | `--dica-alerta` | `#f59e0b` (amber) |
| `informacao` | INF | `bi-info-circle` | `--dica-informacao` | `#3b82f6` (blue) |

### 3.2. Regras de Exibição

| Condição | Ação |
|----------|------|
| `relevancia >= 0.8` | Exibir ícone de estrela (`bi-star-fill`) no header |
| `relevancia < 0.8` | Ocultar ícone de estrela |
| `fonte` está definida | Exibir footer com documento e seção |
| `fonte` é `undefined` | Ocultar footer |
| `fonte.secao` está definida | Exibir "• seção" após documento |
| `fonte.secao` é `undefined` | Exibir apenas documento |

### 3.3. Markdown para HTML

| Markdown | HTML |
|----------|------|
| `**texto**` | `<strong>texto</strong>` |
| `*texto*` | `<em>texto</em>` |
| `` `texto` `` | `<code>texto</code>` |
| `\n` (line break) | `<br>` |

## 4. Estrutura Visual

```
┌─────────────────────────────────────────────────┐
│ Header                                          │
│ ┌──────────┐                        ┌────┐     │
│ │ [icon] LABEL │                     │ ★  │     │ (star se relevancia >= 0.8)
│ └──────────┘                        └────┘     │
├─────────────────────────────────────────────────┤
│ Body                                            │
│                                                 │
│ Título da Dica (h4)                             │
│                                                 │
│ Conteúdo com markdown renderizado:              │
│ - **bold**, *italic*, `code`                    │
│                                                 │
├─────────────────────────────────────────────────┤
│ Footer (se fonte disponível)                    │
│ [icon] Documento • Seção                        │
└─────────────────────────────────────────────────┘
```

### Classes CSS por Elemento

| Elemento | Classe CSS |
|----------|------------|
| Container principal | `.dica-card`, `.dica-card--{tipo}` |
| Header | `.dica-card__header` |
| Badge de tipo | `.dica-card__type` |
| Indicador de relevância | `.dica-card__relevance` |
| Body | `.dica-card__body` |
| Título | `.dica-card__title` |
| Conteúdo | `.dica-card__content` |
| Footer | `.dica-card__footer` |
| Fonte | `.dica-card__source` |
| Seção da fonte | `.dica-card__source-section` |

## 5. Estilo Visual

### 5.1. Características Bloomberg Terminal

- **Background**: Semi-transparente (`rgba(0, 0, 0, 0.4)`)
- **Border**: Borda sutil amber + borda esquerda de 3px na cor do tipo
- **Hover**: Glow effect sutil amber, sem movimento brusco
- **Tipografia**: Monospace para badges e fontes
- **Cores**: Paleta terminal (indigo, teal, amber, blue)
- **Fontes**:
  - Badge: `0.5625rem`, uppercase, `letter-spacing: 0.1em`
  - Título: `0.8125rem`, weight 600
  - Conteúdo: `0.75rem`, line-height 1.5
  - Fonte: `0.625rem`, muted

### 5.2. Variáveis CSS Necessárias

| Variável | Fallback |
|----------|----------|
| `--card-bg` | `rgba(0, 0, 0, 0.4)` |
| `--amber-15` | `rgba(255, 160, 40, 0.15)` |
| `--amber-25` | `rgba(255, 160, 40, 0.25)` |
| `--amber-10` | `rgba(255, 160, 40, 0.1)` |
| `--terminal-text-primary` | `rgba(255, 255, 255, 0.95)` |
| `--terminal-text-secondary` | `rgba(255, 255, 255, 0.7)` |
| `--terminal-text-muted` | `rgba(255, 255, 255, 0.5)` |
| `--accent-amber` | `#f59e0b` |
| `--table-header-bg` | `rgba(0, 0, 0, 0.2)` |
| `--bs-font-monospace` | Sistema |

## 6. Testes Requeridos

### 6.1. Renderização de Conteúdo
- Exibir título da dica no body
- Renderizar conteúdo com markdown
- Converter `**bold**` em `<strong>`
- Converter `*italic*` em `<em>`
- Converter `` `code` `` em `<code>`

### 6.2. Tipo de Dica
- Exibir badge "SUG" para tipo `sugestao`
- Exibir badge "REF" para tipo `referencia`
- Exibir badge "ALT" para tipo `alerta`
- Exibir badge "INF" para tipo `informacao`
- Aplicar classe `.dica-card--{tipo}` ao card
- Exibir ícone correto para cada tipo

### 6.3. Indicador de Relevância
- Exibir estrela quando `relevancia >= 0.8`
- Ocultar estrela quando `relevancia < 0.8`

### 6.4. Footer de Fonte
- Exibir documento e seção quando `fonte` disponível
- Ocultar footer quando `fonte` é `undefined`
- Exibir "Documento • Seção" quando seção existe
- Exibir apenas "Documento" quando seção não existe

### 6.5. Teste Manual
- Verificar aesthetic Bloomberg terminal (amber accents)
- Verificar hover state com glow sutil
- Verificar borda esquerda colorida por tipo
- Verificar tipografia monospace em badges
- Verificar ausência de field binding tags (`{{}}`)

## 7. Referências

| Referência | Caminho |
|------------|---------|
| **Modelo de Dados** | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/models/assistente.model.ts` |
| **Design Spec** | `docs/specs/fundoai/000_component_rework.md` |
| **Diretiva de Testes** | `docs/testing/angular-ui-testing-directive.md` |
| **Slices Anteriores** | `docs/specs/fundoai/01-04*` (wizard integration) |

## 8. Checklist de Validação

Antes de concluir a implementação, verificar:

- [ ] Componente criado como standalone em `components/dica-card/`
- [ ] Arquivos `dica-card.ts` e `dica-card.scss` criados
- [ ] Change detection configurada como `OnPush`
- [ ] Input usando `input.required<Dica>()`
- [ ] Control flow usando `@if` (não `*ngIf`)
- [ ] Função `renderMarkdown()` converte **bold**, *italic*, `code`
- [ ] Badge exibe label correto (REF/SUG/ALT/INF)
- [ ] Ícone Bootstrap correto por tipo
- [ ] Estrela exibida apenas quando `relevancia >= 0.8`
- [ ] Footer exibido apenas quando `fonte` disponível
- [ ] Borda esquerda colorida por tipo
- [ ] Hover state com glow amber
- [ ] Tipografia monospace em badges
- [ ] Suporta `prefers-reduced-motion`
- [ ] Testes unitários criados em `dica-card.spec.ts`
- [ ] Todos os cenários de teste passando
- [ ] Sem field binding tags visíveis no DOM
- [ ] Estética Bloomberg terminal aplicada
