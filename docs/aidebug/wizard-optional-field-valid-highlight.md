# Bug Pattern: Optional Fields Showing Valid Highlight

## Summary

Optional fields in wizard steps were incorrectly showing green valid-state highlighting when they contained valid values, breaking the established UX pattern where optional fields should not display validation success feedback.

## Symptoms

- Optional fields (marked with `(opcional)`) display green border and glow when valid
- Inconsistent behavior between steps - some optional fields highlight, others don't
- Creates visual noise and implies the field is more important than it is

## Root Cause

When creating new wizard steps, developers copied the validation binding pattern from required fields:

```html
<!-- INCORRECT: Optional field with valid highlight -->
<input
  class="form-control step-field__input"
  [class.is-invalid]="isInvalid('fieldName')"
  [class.is-valid]="isValid('fieldName')"    <!-- THIS LINE SHOULD NOT EXIST -->
  formControlName="fieldName"
/>
```

## Correct Pattern

### Required Fields
Required fields should show both invalid (red) and valid (green) states:

```html
<div class="step-field">
  <label class="step-field__label">
    <span class="step-field__label-text">Field Name</span>
    <span class="step-field__required" aria-label="obrigatorio">*</span>
  </label>
  <input
    class="form-control step-field__input"
    [class.is-invalid]="isInvalid('fieldName')"
    [class.is-valid]="isValid('fieldName')"
    formControlName="fieldName"
  />
</div>
```

### Optional Fields
Optional fields should ONLY show invalid (red) state, never valid (green):

```html
<div class="step-field">
  <label class="step-field__label">
    <span class="step-field__label-text">Field Name</span>
    <span class="step-field__optional">(opcional)</span>
  </label>
  <input
    class="form-control step-field__input"
    [class.is-invalid]="isInvalid('fieldName')"
    formControlName="fieldName"
  />
</div>
```

## Reference Implementation

The correct pattern is implemented in `identificacao-step.html` for the "Nome Curto" field:

```html
<!-- Nome Curto - CORRECT optional field implementation -->
<div class="step-field">
  <label for="nomeCurto" class="step-field__label">
    <span class="step-field__label-text">Nome Curto</span>
    <span class="step-field__optional">(opcional)</span>
  </label>
  <input
    type="text"
    class="form-control step-field__input font-monospace"
    [class.is-invalid]="isInvalid('nomeCurto')"
    id="nomeCurto"
    formControlName="nomeCurto"
    placeholder="Ex: FI-VALOR"
    maxlength="50"
  />
</div>
```

## Detection

Search for optional fields with valid highlight binding:

```bash
# Find potential violations
grep -r "step-field__optional" --include="*.html" -A 10 | grep "is-valid"
```

## Files Fixed (2025-01-18)

| File | Fields |
|------|--------|
| `caracteristicas-step.html` | `percentualExterior` |
| `parametros-fidc-step.html` | `prazoMedioCarteira`, `indiceSubordinacaoAlvo`, `provisaoDevedoresDuvidosos`, `limiteConcentracaoCedente`, `limiteConcentracaoSacado`, `registradoraRecebiveis`, `contaRegistradora` |
| `prazos-step.html` | `valorMinimoInicial`, `valorMinimoAdicional`, `valorMinimoResgate`, `valorMinimoPermanencia`, `prazoCarenciaDias` |
| `taxas-step.html` | `dataFimVigencia` |
| `vinculos-step.html` | `dataFim`, `responsavelNome`, `responsavelEmail`, `responsavelTelefone` |

## Special Cases

### Conditionally Required Fields

Some fields are optional by default but become required based on other field values. These should use conditional valid highlighting:

```html
<!-- Rating fields - optional unless ratingMinimo is filled -->
<input
  [class.is-invalid]="form.hasError('agenciaObrigatoria')"
  [class.is-valid]="isFieldValid('agenciaRating') && !form.hasError('agenciaObrigatoria')"
/>
```

### Fields with Cross-Validation

When a field participates in cross-field validation (e.g., date ranges), include the group error in both bindings:

```html
<!-- Date end must be after date start -->
<input
  [class.is-invalid]="isFieldInvalid(i, 'dataFim') || group.hasError('dataFimAnterior')"
  formControlName="dataFim"
/>
```

## Prevention

When creating new wizard steps:

1. Copy from `identificacao-step.html` as the reference implementation
2. Remove `[class.is-valid]` binding from any field marked with `step-field__optional`
3. Review PR diff to ensure no `is-valid` bindings on optional fields

## Related

- CSS styling: `src/styles/wizard/_fields.scss` (`.is-valid` class definition)
- Form component patterns: `apps/core-ledger-ui/CLAUDE.md`
