# Angular 21 UI Testing Directive

## Regra Principal

> **Teste comportamento visível ao usuário, nunca implementação interna.**

---

## O Que Testar

| ✅ SEMPRE Testar | ❌ NUNCA Testar |
|------------------|-----------------|
| Renderização de dados no DOM | Testes "should create" |
| Exibição condicional de elementos | Métodos privados/protected |
| Interações do usuário (click, input) | Variáveis de estado interno |
| Contratos @Input/@Output | Funcionalidade de decorators |
| Estados: empty, null, loading, error | Internos de libs (Material, etc.) |
| Validação de formulários | Getters/setters simples |
| Atributos de acessibilidade | Inicialização do constructor |

---

## Padrões Obrigatórios

### Interação via DOM

| ❌ Proibido | ✅ Correto |
|-------------|-----------|
| `component.filterText = 'x'` | `input.value = 'x'` |
| `component.applyFilter()` | `input.dispatchEvent(new Event('input'))` |
| `expect(component.results)` | `expect(el.querySelectorAll('.result'))` |

### Eventos DOM

| Ação | Código |
|------|--------|
| Click | `element.click()` |
| Input texto | `input.value = 'x'; input.dispatchEvent(new Event('input'))` |
| Blur | `element.dispatchEvent(new Event('blur'))` |
| Tecla Enter | `element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))` |
| Submit form | `form.dispatchEvent(new Event('submit'))` |

### Seletores (ordem de preferência)

| Prioridade | Seletor | Exemplo |
|------------|---------|---------|
| 1 (melhor) | Acessibilidade | `button[aria-label="Submit"]` |
| 2 | Data attribute | `[data-testid="user-card"]` |
| 3 | Semântico | `form.login-form` |
| 4 (evitar) | Classe CSS | `.btn-primary` |

---

## Configuração de Testes

### Setup Padrão

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

describe('ComponentName', () => {
  let fixture: ComponentFixture<ComponentName>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponentName],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentName);
    fixture.detectChanges();
  });
});
```

### Com HTTP

```typescript
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';

// No beforeEach providers:
providers: [provideHttpClient(), provideHttpClientTesting()]

// Injetar:
httpMock = TestBed.inject(HttpTestingController);

// No afterEach (OBRIGATÓRIO):
httpMock.verify();
```

---

## Regras Críticas

### 1. Change Detection Manual (Angular 21 é zoneless)

Chamar `fixture.detectChanges()` APÓS:
- Setar inputs
- Disparar eventos DOM
- Atualizar signals
- Completar requisições HTTP
- Avançar timers

### 2. Timers (Vitest)

| ❌ Não funciona | ✅ Usar |
|-----------------|--------|
| `fakeAsync()` | `vi.useFakeTimers()` |
| `tick(1000)` | `vi.advanceTimersByTime(1000)` |
| — | `vi.useRealTimers()` (cleanup) |

### 3. Signal Inputs

```typescript
fixture.componentRef.setInput('value', 42);
fixture.detectChanges();
```

### 4. Output Events

```typescript
const spy = vi.spyOn(component.eventName, 'emit');
// ... trigger action ...
expect(spy).toHaveBeenCalledWith(expectedValue);
```

### 5. ngOnChanges (quando necessário)

```typescript
import { SimpleChange } from '@angular/core';

component.userId = 123;
component.ngOnChanges({
  userId: new SimpleChange(null, 123, true)
});
```

---

## Mocking

| Mockar | Não Mockar |
|--------|------------|
| Requisições HTTP | Serviços Angular (ChangeDetectorRef, etc.) |
| APIs externas | Funções utilitárias simples |
| LocalStorage/SessionStorage | Componentes filhos (preferir integração) |
| Router navigation | Serviços sem side effects |
| Operações com tempo | — |

### HTTP Mock Pattern

```typescript
// 1. Trigger ação
component.loadData();

// 2. Interceptar e responder
const req = httpMock.expectOne('/api/endpoint');
expect(req.request.method).toBe('GET');
req.flush(mockData);

// 3. Verificar DOM
fixture.detectChanges();
expect(fixture.nativeElement.querySelector('.data')).toBeTruthy();
```

---

## Nomes de Testes

| ❌ Vago | ✅ Descreve comportamento |
|---------|---------------------------|
| `'works correctly'` | `'displays validation error when email invalid'` |
| `'should handle input'` | `'disables submit button while saving'` |
| `'processes data'` | `'shows loading spinner during fetch'` |

---

## Anti-Patterns

| Anti-Pattern | Problema | Correção |
|--------------|----------|----------|
| Testar métodos diretamente | Não reflete uso real | Testar via DOM |
| `NO_ERRORS_SCHEMA` | Esconde erros de template | Importar componentes |
| Mock excessivo | Testes frágeis | Usar serviços reais quando possível |
| Testar features do Angular | Redundante | Testar comportamento do componente |
| Testes dependentes | Falhas em cascata | Cada teste independente |

---

## Decisão: Unit vs Integration

| Cenário | Abordagem |
|---------|-----------|
| Fluxo multi-step | Integration |
| Componente com filhos | Integration |
| Lógica de negócio isolada | Unit |
| Tratamento de erro HTTP | Unit |
| Navegação/routing | Integration |
| Função de cálculo pura | Unit |

---

## Checklist Antes de Commitar

- [ ] Interações usam eventos DOM (não chamadas de método)
- [ ] Assertions verificam output renderizado (não propriedades)
- [ ] Nomes descrevem comportamento visível
- [ ] `fixture.detectChanges()` após mudanças de estado
- [ ] Sem `fakeAsync/tick` (usar `vi.useFakeTimers()`)
- [ ] HTTP mocks usam `HttpTestingController` com `verify()`
- [ ] Sem `NO_ERRORS_SCHEMA`
- [ ] Testes independentes (qualquer ordem)
- [ ] Mocks apenas em fronteiras externas
- [ ] Sem testes "should create"

---

## Quick Reference

```typescript
// Queries
fixture.nativeElement.querySelector('.class')
fixture.nativeElement.querySelectorAll('button')

// Inputs
fixture.componentRef.setInput('prop', value)

// Outputs
vi.spyOn(component.output, 'emit')

// Timers
vi.useFakeTimers()
vi.advanceTimersByTime(1000)
vi.useRealTimers()

// HTTP
httpMock.expectOne('/api/path').flush(data)
httpMock.verify()
```
