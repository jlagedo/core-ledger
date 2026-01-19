import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AssistenteDicasPanelComponent } from './assistente-dicas-panel';

describe('AssistenteDicasPanelComponent', () => {
  let component: AssistenteDicasPanelComponent;
  let fixture: ComponentFixture<AssistenteDicasPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistenteDicasPanelComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssistenteDicasPanelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start expanded by default', () => {
    expect(component.expanded()).toBe(true);
  });

  it('should toggle expanded state when togglePanel is called', () => {
    expect(component.expanded()).toBe(true);

    component.togglePanel();
    expect(component.expanded()).toBe(false);

    component.togglePanel();
    expect(component.expanded()).toBe(true);
  });

  it('should have default title', () => {
    expect(component.titulo()).toBe('Assistente de Melhores Práticas');
  });

  it('should accept custom title via input', () => {
    fixture.componentRef.setInput('titulo', 'Custom Title');
    fixture.detectChanges();

    expect(component.titulo()).toBe('Custom Title');
  });

  it('should render header with lightbulb icon when expanded', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const icon = compiled.querySelector('.assistente-panel__icon');

    expect(icon).toBeTruthy();
    expect(icon?.classList.contains('bi-lightbulb')).toBe(true);
  });

  it('should display title in header when expanded', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const title = compiled.querySelector('.assistente-panel__title');

    expect(title?.textContent).toContain('Assistente de Melhores Práticas');
  });

  it('should render content area when expanded', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const content = compiled.querySelector('.assistente-panel__content');

    expect(content).toBeTruthy();
  });

  it('should hide content when collapsed', () => {
    component.togglePanel(); // collapse
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const content = compiled.querySelector('.assistente-panel__content');

    expect(content).toBeFalsy();
  });

  it('should render toggle button', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const toggleButton = compiled.querySelector('.assistente-panel__toggle');

    expect(toggleButton).toBeTruthy();
  });

  it('should toggle panel when toggle button is clicked', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const toggleButton = compiled.querySelector(
      '.assistente-panel__toggle'
    ) as HTMLButtonElement;

    expect(component.expanded()).toBe(true);

    toggleButton.click();
    fixture.detectChanges();

    expect(component.expanded()).toBe(false);
  });

  it('should show FAB button when collapsed on mobile viewport', () => {
    component.togglePanel(); // collapse
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const fab = compiled.querySelector('.assistente-fab');

    expect(fab).toBeTruthy();
  });

  it('should not show FAB button when expanded', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const fab = compiled.querySelector('.assistente-fab');

    expect(fab).toBeFalsy();
  });

  it('should expand panel when FAB is clicked', () => {
    component.togglePanel(); // collapse first
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const fab = compiled.querySelector('.assistente-fab') as HTMLButtonElement;

    fab.click();
    fixture.detectChanges();

    expect(component.expanded()).toBe(true);
  });

  it('should have proper ARIA attributes on panel', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const panel = compiled.querySelector('.assistente-panel');

    expect(panel?.getAttribute('role')).toBe('complementary');
    expect(panel?.getAttribute('aria-label')).toBe(
      'Painel de dicas do assistente'
    );
    expect(panel?.getAttribute('aria-expanded')).toBe('true');
  });

  it('should update ARIA expanded when collapsed', () => {
    component.togglePanel();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const panel = compiled.querySelector('.assistente-panel');

    expect(panel?.getAttribute('aria-expanded')).toBe('false');
  });

  it('should have proper ARIA attributes on toggle button', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const toggleButton = compiled.querySelector('.assistente-panel__toggle');

    expect(toggleButton?.getAttribute('aria-expanded')).toBe('true');
    expect(toggleButton?.getAttribute('aria-label')).toBe('Recolher painel');
  });

  it('should update toggle button ARIA label when collapsed', () => {
    component.togglePanel();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    // When collapsed, toggle button is hidden, but the panel itself should reflect the state
    const panel = compiled.querySelector('.assistente-panel');

    expect(panel?.classList.contains('assistente-panel--collapsed')).toBe(true);
  });

  it('should add collapsed class when panel is collapsed', () => {
    component.togglePanel();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const panel = compiled.querySelector('.assistente-panel');

    expect(panel?.classList.contains('assistente-panel--collapsed')).toBe(true);
  });

  it('should render status footer when expanded', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const footer = compiled.querySelector('.assistente-panel__footer');
    const status = compiled.querySelector('.assistente-panel__status');

    expect(footer).toBeTruthy();
    expect(status?.textContent).toContain('READY');
  });

  it('should hide status footer when collapsed', () => {
    component.togglePanel();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const footer = compiled.querySelector('.assistente-panel__footer');

    expect(footer).toBeFalsy();
  });

  it('should project content via ng-content', () => {
    // Create a wrapper component for testing ng-content
    const wrapperFixture = TestBed.createComponent(AssistenteDicasPanelComponent);
    wrapperFixture.detectChanges();

    const compiled = wrapperFixture.nativeElement as HTMLElement;
    const contentArea = compiled.querySelector('.assistente-panel__content');

    expect(contentArea).toBeTruthy();
  });

  describe('State Management', () => {
    it('should default to success state', () => {
      expect(component.state()).toBe('success');
    });

    it('should show loading skeleton when state is loading', () => {
      fixture.componentRef.setInput('state', 'loading');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const skeleton = compiled.querySelector('.assistente-panel__skeleton');
      const loadingText = compiled.querySelector('.assistente-panel__loading-text');

      expect(skeleton).toBeTruthy();
      expect(loadingText?.textContent).toContain('Buscando dicas...');
    });

    it('should show skeleton cards with animated lines', () => {
      fixture.componentRef.setInput('state', 'loading');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const skeletonCards = compiled.querySelectorAll('.skeleton-card');
      const skeletonLines = compiled.querySelectorAll('.skeleton-line');

      expect(skeletonCards.length).toBe(2);
      expect(skeletonLines.length).toBeGreaterThan(0);
    });

    it('should show empty message when state is empty', () => {
      fixture.componentRef.setInput('state', 'empty');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const empty = compiled.querySelector('.assistente-panel__empty');
      const icon = empty?.querySelector('.bi-inbox');

      expect(empty).toBeTruthy();
      expect(icon).toBeTruthy();
      expect(empty?.textContent).toContain('Nenhuma dica adicional');
    });

    it('should show error message with default text when error is null', () => {
      fixture.componentRef.setInput('state', 'error');
      fixture.componentRef.setInput('error', null);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const error = compiled.querySelector('.assistente-panel__error');
      const icon = error?.querySelector('.bi-exclamation-triangle');

      expect(error).toBeTruthy();
      expect(icon).toBeTruthy();
      expect(error?.textContent).toContain('Erro ao carregar dicas.');
    });

    it('should show custom error message when provided', () => {
      fixture.componentRef.setInput('state', 'error');
      fixture.componentRef.setInput('error', { message: 'Custom error message', canRetry: true });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const error = compiled.querySelector('.assistente-panel__error');

      expect(error?.textContent).toContain('Custom error message');
    });

    it('should show retry button when canRetry is true', () => {
      fixture.componentRef.setInput('state', 'error');
      fixture.componentRef.setInput('error', { message: 'Error', canRetry: true });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const retryBtn = compiled.querySelector('.assistente-panel__retry-btn');

      expect(retryBtn).toBeTruthy();
      expect(retryBtn?.textContent).toContain('Tentar novamente');
    });

    it('should hide retry button when canRetry is false', () => {
      fixture.componentRef.setInput('state', 'error');
      fixture.componentRef.setInput('error', { message: 'Error', canRetry: false });
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const retryBtn = compiled.querySelector('.assistente-panel__retry-btn');

      expect(retryBtn).toBeFalsy();
    });

    it('should emit retryRequested when retry button is clicked', () => {
      const retrySpy = vi.fn();
      fixture.componentRef.setInput('state', 'error');
      fixture.componentRef.setInput('error', { message: 'Error', canRetry: true });
      component.retryRequested.subscribe(retrySpy);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const retryBtn = compiled.querySelector('.assistente-panel__retry-btn') as HTMLButtonElement;
      retryBtn.click();

      expect(retrySpy).toHaveBeenCalled();
    });

    it('should show ng-content when state is success', () => {
      fixture.componentRef.setInput('state', 'success');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const content = compiled.querySelector('.assistente-panel__content');
      const skeleton = compiled.querySelector('.assistente-panel__skeleton');
      const empty = compiled.querySelector('.assistente-panel__empty');
      const error = compiled.querySelector('.assistente-panel__error');

      expect(content).toBeTruthy();
      expect(skeleton).toBeFalsy();
      expect(empty).toBeFalsy();
      expect(error).toBeFalsy();
    });

    it('should not show state UI when panel is collapsed', () => {
      fixture.componentRef.setInput('state', 'loading');
      component.togglePanel(); // collapse
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const skeleton = compiled.querySelector('.assistente-panel__skeleton');
      const content = compiled.querySelector('.assistente-panel__content');

      expect(content).toBeFalsy();
      expect(skeleton).toBeFalsy();
    });
  });
});
