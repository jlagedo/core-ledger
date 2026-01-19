# Angular 21 UI Testing Directive for Claude Code

## Core Testing Mandate

**PRIMARY RULE: Test behavior visible to users, never internal implementation.**

When writing tests for Angular 21 components with Vitest:
1. ALL interactions MUST go through the DOM (click elements, type into inputs, submit forms)
2. ALL assertions MUST verify rendered output (text content, element presence, CSS classes, attributes)
3. NEVER call component methods directly (except lifecycle hooks when required)
4. NEVER access component instance properties (except for Input/Output verification)

## Decision Tree: What to Test

### ✅ ALWAYS Test These
- Template rendering: does data bind correctly to the DOM?
- Conditional display: do elements show/hide based on state?
- User interactions: clicking buttons, typing into inputs, selecting options
- @Input/@Output contracts: does component respond to parent inputs and emit expected outputs?
- Edge cases: empty data, null values, error states, loading states
- Form validation: error messages, disabled states, submission behavior
- Accessibility attributes: ARIA labels, roles, keyboard navigation

### ❌ NEVER Test These
- "should create" boilerplate tests (skip entirely)
- Protected/private methods directly
- Internal state variables (like `private counter = 0`)
- Framework decorators functionality (@Input, @Output, @ViewChild work by default)
- Third-party library internals (Angular Material, ngx-translate, etc.)
- Simple getters/setters with no logic
- Constructor initialization

## Code Pattern Requirements

### Pattern 1: DOM-Based Interaction (MANDATORY)
```typescript
// ✅ CORRECT: Interact through DOM
it('displays filtered results when filter applied', () => {
  const input = fixture.nativeElement.querySelector('input[name="search"]');
  input.value = 'Angular';
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
  
  const results = fixture.nativeElement.querySelectorAll('.result-item');
  expect(results.length).toBe(3);
  expect(results[0].textContent).toContain('Angular');
});

// ❌ FORBIDDEN: Direct method calls
it('filters results', () => {
  component.filterText = 'Angular';
  component.applyFilter();
  expect(component.filteredResults.length).toBe(3);
});
```

### Pattern 2: Signal Input Testing
```typescript
import { signal, inputBinding } from '@angular/core';

it('updates display when signal input changes', () => {
  const valueSignal = signal(42);
  const fixture = TestBed.createComponent(DisplayComponent, {
    bindings: [inputBinding('value', valueSignal)],
  });
  
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('42');
  
  valueSignal.set(100);
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('100');
});
```

### Pattern 3: Async Operations (Vitest Timer Control)
```typescript
import { vi } from 'vitest';

// ✅ CORRECT: Use Vitest fake timers
it('shows success message after delay', async () => {
  vi.useFakeTimers();
  
  const button = fixture.nativeElement.querySelector('button');
  button.click();
  fixture.detectChanges();
  
  vi.advanceTimersByTime(3000);
  fixture.detectChanges();
  
  expect(fixture.nativeElement.textContent).toContain('Success');
  vi.useRealTimers();
});

// ❌ FORBIDDEN: fakeAsync/tick do not work with Vitest
it('old approach', fakeAsync(() => {
  tick(3000); // This will fail
}));
```

### Pattern 4: HTTP Testing
```typescript
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  httpMock = TestBed.inject(HttpTestingController);
});

it('loads and displays data from API', () => {
  component.loadData();
  
  const req = httpMock.expectOne('/api/users');
  req.flush([{ id: 1, name: 'Alice' }]);
  fixture.detectChanges();
  
  const items = fixture.nativeElement.querySelectorAll('.user-item');
  expect(items.length).toBe(1);
  expect(items[0].textContent).toContain('Alice');
});

afterEach(() => {
  httpMock.verify(); // ALWAYS verify no outstanding requests
});
```

### Pattern 5: Form Testing
```typescript
it('shows validation error for invalid email', () => {
  const emailInput = fixture.nativeElement.querySelector('input[name="email"]');
  const submitButton = fixture.nativeElement.querySelector('button[type="submit"]');
  
  emailInput.value = 'invalid-email';
  emailInput.dispatchEvent(new Event('input'));
  emailInput.dispatchEvent(new Event('blur'));
  fixture.detectChanges();
  
  const errorMessage = fixture.nativeElement.querySelector('.error-message');
  expect(errorMessage.textContent).toContain('valid email');
  expect(submitButton.disabled).toBe(true);
});
```

### Pattern 6: Event Emission Testing
```typescript
it('emits selection event when item clicked', () => {
  const emitSpy = vi.spyOn(component.itemSelected, 'emit');
  
  const item = fixture.nativeElement.querySelector('.item[data-id="123"]');
  item.click();
  fixture.detectChanges();
  
  expect(emitSpy).toHaveBeenCalledWith({ id: '123', name: 'Item Name' });
});
```

## Mocking Strategy

### DO Mock These
- HTTP requests (use `provideHttpClientTesting` + `HttpTestingController`)
- External API calls
- LocalStorage/SessionStorage access
- Router navigation (use `provideRouter([])`)
- Time-dependent operations (use `vi.useFakeTimers()`)

### DON'T Mock These
- Angular's built-in services (ChangeDetectorRef, Renderer2, etc.)
- Simple utility functions
- Child components (unless performance is critical - prefer integration tests)
- Services with no side effects

### HTTP Mock Template
```typescript
// In test file
const httpMock = TestBed.inject(HttpTestingController);

// Trigger action that makes HTTP call
component.fetchData();

// Mock the response
const req = httpMock.expectOne('/api/endpoint');
expect(req.request.method).toBe('GET');
req.flush(mockData);

// Verify DOM updated
fixture.detectChanges();
expect(fixture.nativeElement.querySelector('.data-display')).toBeTruthy();

// CRITICAL: Always verify no pending requests
httpMock.verify();
```

## Test Structure Template

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { vi } from 'vitest';

describe('ComponentName', () => {
  let fixture: ComponentFixture<ComponentName>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponentName], // Standalone components
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComponentName);
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges(); // Initial render
  });

  afterEach(() => {
    httpMock?.verify(); // Verify no outstanding HTTP requests
  });

  it('renders initial state correctly', () => {
    const element = fixture.nativeElement.querySelector('.target-element');
    expect(element.textContent).toContain('Expected Text');
  });

  // Add behavioral tests here
});
```

## Critical Rules for Test Quality

### Rule 1: Descriptive Test Names
```typescript
// ❌ BAD: Vague description
it('works correctly', () => {});
it('should handle input', () => {});

// ✅ GOOD: Describes observable behavior
it('displays validation error when email format is invalid', () => {});
it('disables submit button while form is saving', () => {});
it('shows loading spinner during data fetch', () => {});
```

### Rule 2: Manual Change Detection
Angular 21 is zoneless by default. ALWAYS call `fixture.detectChanges()` after:
- Setting component inputs
- Triggering DOM events
- Updating signals
- HTTP request completions
- Timer advancement

```typescript
input.value = 'new value';
input.dispatchEvent(new Event('input'));
fixture.detectChanges(); // REQUIRED
```

### Rule 3: Lifecycle Hook Invocation
When setting @Input values manually, invoke `ngOnChanges`:

```typescript
import { SimpleChange } from '@angular/core';

component.userId = 123;
component.ngOnChanges({
  userId: new SimpleChange(null, 123, true)
});
fixture.detectChanges();
```

### Rule 4: Element Selection Best Practices
```typescript
// Priority order (best to worst):
// 1. Accessible queries (preferred)
const button = fixture.nativeElement.querySelector('button[aria-label="Submit"]');
const input = fixture.nativeElement.querySelector('input[name="email"]');

// 2. Data attributes (good for test-specific hooks)
const item = fixture.nativeElement.querySelector('[data-testid="user-card"]');

// 3. Semantic selectors (acceptable)
const form = fixture.nativeElement.querySelector('form.login-form');

// 4. Class names (avoid - couples tests to styling)
const element = fixture.nativeElement.querySelector('.btn-primary'); // Last resort
```

### Rule 5: Test Independence
Each test must be completely independent:
- Set up all required state in the test or beforeEach
- Don't rely on test execution order
- Clean up after tests (use afterEach)
- Don't share mutable state between tests

```typescript
// ❌ BAD: Tests depend on each other
it('initializes counter', () => {
  expect(component.count).toBe(0);
});

it('increments counter', () => {
  component.increment(); // Assumes previous test state
  expect(component.count).toBe(1);
});

// ✅ GOOD: Each test is independent
it('initializes counter to zero', () => {
  expect(fixture.nativeElement.textContent).toContain('Count: 0');
});

it('increments counter when button clicked', () => {
  const button = fixture.nativeElement.querySelector('button');
  button.click();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Count: 1');
});
```

## Common Anti-Patterns to Avoid

### Anti-Pattern 1: Testing Component Class Methods
```typescript
// ❌ FORBIDDEN
it('calculates total', () => {
  component.items = [{ price: 10 }, { price: 20 }];
  expect(component.calculateTotal()).toBe(30);
});

// ✅ CORRECT: Test through rendered output
it('displays correct total for cart items', () => {
  component.items = [{ price: 10 }, { price: 20 }];
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('.total').textContent).toContain('30');
});
```

### Anti-Pattern 2: Using NO_ERRORS_SCHEMA
```typescript
// ❌ BAD: Hides template errors
TestBed.configureTestingModule({
  schemas: [NO_ERRORS_SCHEMA]
});

// ✅ GOOD: Import or mock child components explicitly
TestBed.configureTestingModule({
  imports: [ParentComponent, ChildComponent]
});
```

### Anti-Pattern 3: Excessive Mocking
```typescript
// ❌ BAD: Mocking simple services
const mockUserService = {
  getUsername: vi.fn().mockReturnValue('John')
};

// ✅ GOOD: Use real service for simple logic
TestBed.configureTestingModule({
  providers: [UserService]
});
```

### Anti-Pattern 4: Testing Framework Features
```typescript
// ❌ SKIP: Angular's @Input works
it('accepts input value', () => {
  component.value = 42;
  expect(component.value).toBe(42);
});

// ✅ TEST: Component's response to input
it('displays formatted value from input', () => {
  fixture.componentRef.setInput('value', 42);
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('$42.00');
});
```

## Integration vs Unit Testing Decision Matrix

| Scenario | Approach | Rationale |
|----------|----------|-----------|
| Complex user flow (multi-step form) | Integration test | Tests real user experience |
| Component with multiple child components | Integration test | Verifies component interaction |
| Isolated business logic | Unit test | Fast, focused on edge cases |
| API error handling | Unit test | Control exact error scenarios |
| Routing navigation | Integration test | Verify entire navigation flow |
| Pure calculation function | Unit test | Test logic in isolation |

## Checklist Before Committing Tests

- [ ] All interactions use DOM events (no direct method calls)
- [ ] All assertions verify rendered output (no component property checks)
- [ ] Test names describe user-visible behavior
- [ ] `fixture.detectChanges()` called after state changes
- [ ] No `fakeAsync/tick` (use `vi.useFakeTimers()` instead)
- [ ] HTTP mocks use `HttpTestingController` with `verify()`
- [ ] No `NO_ERRORS_SCHEMA` unless absolutely necessary
- [ ] Tests are independent (can run in any order)
- [ ] Mocks limited to external boundaries (HTTP, storage, timers)
- [ ] No "should create" boilerplate tests

## Quick Reference: Testing Tools

```typescript
// DOM Queries
fixture.nativeElement.querySelector('.class')
fixture.nativeElement.querySelectorAll('button')

// Events
element.click()
element.dispatchEvent(new Event('input'))
element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))

// Change Detection
fixture.detectChanges()

// Component Input/Output
fixture.componentRef.setInput('propertyName', value)
vi.spyOn(component.outputEvent, 'emit')

// Async/Timers
vi.useFakeTimers()
vi.advanceTimersByTime(1000)
vi.useRealTimers()

// HTTP
httpMock.expectOne('/api/path')
req.flush(mockData)
httpMock.verify()
```

## Example: Complete Component Test

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { UserListComponent } from './user-list.component';
import { vi } from 'vitest';

describe('UserListComponent', () => {
  let fixture: ComponentFixture<UserListComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UserListComponent);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('displays loading state while fetching users', () => {
    fixture.detectChanges(); // Triggers ngOnInit -> HTTP call
    
    const spinner = fixture.nativeElement.querySelector('.loading-spinner');
    expect(spinner).toBeTruthy();
  });

  it('displays user list after successful fetch', () => {
    fixture.detectChanges();
    
    const req = httpMock.expectOne('/api/users');
    req.flush([
      { id: 1, name: 'Alice', email: 'alice@example.com' },
      { id: 2, name: 'Bob', email: 'bob@example.com' }
    ]);
    fixture.detectChanges();
    
    const userCards = fixture.nativeElement.querySelectorAll('.user-card');
    expect(userCards.length).toBe(2);
    expect(userCards[0].textContent).toContain('Alice');
    expect(userCards[1].textContent).toContain('Bob');
  });

  it('displays error message when fetch fails', () => {
    fixture.detectChanges();
    
    const req = httpMock.expectOne('/api/users');
    req.flush('Server error', { status: 500, statusText: 'Internal Server Error' });
    fixture.detectChanges();
    
    const errorMsg = fixture.nativeElement.querySelector('.error-message');
    expect(errorMsg.textContent).toContain('Failed to load users');
  });

  it('filters users when search input changed', () => {
    fixture.detectChanges();
    
    const req = httpMock.expectOne('/api/users');
    req.flush([
      { id: 1, name: 'Alice', email: 'alice@example.com' },
      { id: 2, name: 'Bob', email: 'bob@example.com' },
      { id: 3, name: 'Charlie', email: 'charlie@example.com' }
    ]);
    fixture.detectChanges();
    
    const searchInput = fixture.nativeElement.querySelector('input[name="search"]');
    searchInput.value = 'ali';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    
    const visibleUsers = fixture.nativeElement.querySelectorAll('.user-card:not(.hidden)');
    expect(visibleUsers.length).toBe(1);
    expect(visibleUsers[0].textContent).toContain('Alice');
  });

  it('emits user selection when card clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.userSelected, 'emit');
    
    fixture.detectChanges();
    const req = httpMock.expectOne('/api/users');
    req.flush([{ id: 1, name: 'Alice', email: 'alice@example.com' }]);
    fixture.detectChanges();
    
    const userCard = fixture.nativeElement.querySelector('.user-card');
    userCard.click();
    
    expect(emitSpy).toHaveBeenCalledWith({ id: 1, name: 'Alice', email: 'alice@example.com' });
  });
});
```

---

## Summary: Core Principles

1. **Test through the DOM** - Users interact with rendered HTML, not TypeScript classes
2. **Verify visible output** - Assert on text content, element presence, classes, attributes
3. **Use Vitest patterns** - `vi.useFakeTimers()` not `fakeAsync()`, import from 'vitest'
4. **Mock external boundaries only** - HTTP, timers, storage; not internal services
5. **Write independent tests** - Each test must work in isolation
6. **Describe behavior, not implementation** - Test names explain what users see/do
7. **Favor integration over unit** - Test component trees working together when practical
8. **Skip boilerplate** - No "should create" tests, no testing framework features

**When in doubt: if a user can't see it or do it, don't test it.**
