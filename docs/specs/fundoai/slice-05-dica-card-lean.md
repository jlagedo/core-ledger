# Slice 05: Dica Card Component

## Requisitos Obrigatórios

### Estrutura do Componente

| Requisito | Valor |
|-----------|-------|
| Localização | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/dica-card/` |
| Arquivos | `dica-card.ts`, `dica-card.scss` |
| Standalone | Sim |
| Change Detection | OnPush |
| Input | `dica: Dica` (required, usar signals) |
| Control Flow | Usar `@if`, `@for` (não usar `*ngIf`, `*ngFor`) |

### Modelo de Dados

```typescript
// Usar modelo existente em: ../../models/assistente.model
interface Dica {
  id: string;
  tipo: TipoDica;
  titulo: string;
  conteudo: string;
  fonte?: { documento: string; secao?: string; dataAtualizacao: string };
  relevancia: number; // 0 a 1
}

type TipoDica = 'referencia' | 'sugestao' | 'alerta' | 'informacao';
```

---

## Regras de Negócio

### Mapeamento de Tipos

| `tipo` | Badge | Ícone | Cor |
|--------|-------|-------|-----|
| `referencia` | REF | `bi-book` | `#6366f1` |
| `sugestao` | SUG | `bi-lightbulb` | `#14b8a6` |
| `alerta` | ALT | `bi-exclamation-triangle` | `#f59e0b` |
| `informacao` | INF | `bi-info-circle` | `#3b82f6` |

### Renderização Condicional

| Condição | Comportamento |
|----------|---------------|
| `relevancia >= 0.8` | Exibir ícone estrela (`bi-star-fill`) no header |
| `relevancia < 0.8` | Não exibir estrela |
| `fonte` existe | Exibir footer com documento |
| `fonte` não existe | Não renderizar footer |
| `fonte.secao` existe | Exibir seção com separador "•" |
| `fonte.secao` não existe | Não exibir seção |

### Conversão Markdown → HTML

| Input | Output |
|-------|--------|
| `**texto**` | `<strong>texto</strong>` |
| `*texto*` | `<em>texto</em>` |
| `` `texto` `` | `<code>texto</code>` |
| `\n` | `<br>` |

---

## Estrutura Visual

```
┌─────────────────────────────────────────┐
│ [icon] BADGE                        ★   │  ← header (★ só se relevancia >= 0.8)
├─────────────────────────────────────────┤
│ Título da Dica                          │
│ Conteúdo com **markdown** renderizado   │  ← body
├─────────────────────────────────────────┤
│ 📄 Documento • Seção                    │  ← footer (só se fonte existe)
└─────────────────────────────────────────┘
     ↑
     └── borda esquerda colorida por tipo
```

---

## Estilo Visual

### Tema Bloomberg Terminal

- Background: escuro com transparência (`rgba(0, 0, 0, 0.4)`)
- Bordas: amber sutil (`rgba(255, 160, 40, 0.15)`)
- Borda esquerda: 3px sólida na cor do tipo
- Fonte badge: monospace, uppercase, letter-spacing 0.1em

### Interações

| Estado | Efeito |
|--------|--------|
| Hover | Glow sutil amber, borda mais visível |
| `prefers-reduced-motion` | Desabilitar transições |

---

## Testes Requeridos

### Casos Obrigatórios

**Tipos e Badges:**
- Cada tipo (`referencia`, `sugestao`, `alerta`, `informacao`) exibe badge correto
- Ícone correto para cada tipo
- Classe CSS correta aplicada ao card

**Relevância:**
- `relevancia = 0.8` → estrela visível
- `relevancia = 0.79` → estrela não visível

**Fonte:**
- `fonte` definida → footer visível com documento
- `fonte` undefined → footer não renderizado
- `fonte.secao` definida → seção visível com "•"
- `fonte.secao` undefined → seção não renderizada

**Markdown:**
- Bold renderiza como `<strong>`
- Italic renderiza como `<em>`
- Code renderiza como `<code>`

---

## Referências

- Padrão de componentes: `apps/core-ledger-ui/src/app/shared/components/`
- Variáveis CSS: `apps/core-ledger-ui/src/styles/_variables.scss`
- Testes: seguir `docs/testing/angular-ui-testing-directive.md`

---

## Checklist de Validação

Antes de concluir, confirmar:

- [ ] Componente standalone com OnPush
- [ ] Usa `input.required` (signals)
- [ ] Usa `@if` (não `*ngIf`)
- [ ] Badge REF/SUG/ALT/INF conforme tabela
- [ ] Cores exatas conforme tabela
- [ ] Estrela aparece apenas se `relevancia >= 0.8`
- [ ] Footer aparece apenas se `fonte` existe
- [ ] Markdown converte corretamente
- [ ] Hover com glow effect
- [ ] `prefers-reduced-motion` implementado
- [ ] Todos os testes obrigatórios passando
