# Slice 15: Document Admin UI (Deferred - Phase 4)

## Objective

Create a basic Angular admin interface for managing knowledge base documents.

## Scope

- Document list page with filtering
- Document upload modal
- Document details/edit modal
- Activate/deactivate functionality

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality.

## Technical Details

### File Locations

```
apps/core-ledger-ui/src/app/features/admin/
└── conhecimento/
    ├── conhecimento.routes.ts
    ├── pages/
    │   └── documentos-list/
    │       ├── documentos-list.component.ts
    │       ├── documentos-list.component.html
    │       └── documentos-list.component.scss
    ├── components/
    │   ├── documento-upload-modal/
    │   │   ├── documento-upload-modal.component.ts
    │   │   ├── documento-upload-modal.component.html
    │   │   └── documento-upload-modal.component.scss
    │   └── documento-edit-modal/
    │       └── ...
    └── services/
        └── documentos.service.ts
```

### Routes Configuration

```typescript
// conhecimento.routes.ts
import { Routes } from '@angular/router';

export const CONHECIMENTO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/documentos-list/documentos-list.component')
        .then(m => m.DocumentosListComponent),
    title: 'Base de Conhecimento'
  }
];
```

### Documents Service

```typescript
// documentos.service.ts
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { DocumentosConhecimentoClient, DocumentoDto, DocumentoListResponse, UploadDocumentoRequest } from '@core-ledger/api-client';

@Injectable({
  providedIn: 'root'
})
export class DocumentosService {
  private readonly apiClient = inject(DocumentosConhecimentoClient);

  listar(params: {
    tipoDocumento?: string;
    ativo?: boolean;
    busca?: string;
    page?: number;
    pageSize?: number;
  }): Observable<DocumentoListResponse> {
    return this.apiClient.listar(
      params.tipoDocumento,
      params.ativo,
      params.busca,
      params.page,
      params.pageSize
    );
  }

  obterPorId(id: string): Observable<DocumentoDto> {
    return this.apiClient.obterPorId(id);
  }

  upload(arquivo: File, dados: UploadDocumentoRequest): Observable<string> {
    return this.apiClient.upload(arquivo, dados);
  }

  atualizar(id: string, dados: Partial<UploadDocumentoRequest>): Observable<void> {
    return this.apiClient.atualizar(id, dados);
  }

  desativar(id: string): Observable<void> {
    return this.apiClient.desativar(id);
  }
}
```

### Documents List Component

```typescript
// documentos-list.component.ts
import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentosService } from '../../services/documentos.service';
import { DocumentoUploadModalComponent } from '../../components/documento-upload-modal/documento-upload-modal.component';
import { DocumentoDto } from '@core-ledger/api-client';

@Component({
  selector: 'app-documentos-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DocumentoUploadModalComponent],
  templateUrl: './documentos-list.component.html',
  styleUrl: './documentos-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocumentosListComponent {
  private readonly documentosService = inject(DocumentosService);

  // State
  documentos = signal<DocumentoDto[]>([]);
  total = signal(0);
  totalChunks = signal(0);
  loading = signal(false);
  showUploadModal = signal(false);

  // Filters
  filtroTipo = signal<string>('');
  filtroAtivo = signal<boolean | null>(true);
  filtroBusca = signal('');
  page = signal(1);
  pageSize = signal(20);

  // Computed
  tiposDocumento = ['anbima', 'cvm', 'interno', 'mercado'];

  constructor() {
    this.carregarDocumentos();
  }

  carregarDocumentos(): void {
    this.loading.set(true);

    this.documentosService.listar({
      tipoDocumento: this.filtroTipo() || undefined,
      ativo: this.filtroAtivo() ?? undefined,
      busca: this.filtroBusca() || undefined,
      page: this.page(),
      pageSize: this.pageSize()
    }).subscribe({
      next: (response) => {
        this.documentos.set(response.documentos);
        this.total.set(response.total);
        this.totalChunks.set(response.totalChunks);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading documents:', err);
        this.loading.set(false);
      }
    });
  }

  onFiltroChange(): void {
    this.page.set(1);
    this.carregarDocumentos();
  }

  onPageChange(newPage: number): void {
    this.page.set(newPage);
    this.carregarDocumentos();
  }

  abrirUploadModal(): void {
    this.showUploadModal.set(true);
  }

  fecharUploadModal(): void {
    this.showUploadModal.set(false);
  }

  onUploadSuccess(): void {
    this.fecharUploadModal();
    this.carregarDocumentos();
  }

  desativarDocumento(doc: DocumentoDto): void {
    if (!confirm(`Desativar documento "${doc.nome}"?`)) return;

    this.documentosService.desativar(doc.id).subscribe({
      next: () => this.carregarDocumentos(),
      error: (err) => alert('Erro ao desativar documento')
    });
  }

  getTipoBadgeClass(tipo: string): string {
    const classes: Record<string, string> = {
      'anbima': 'bg-info',
      'cvm': 'bg-primary',
      'interno': 'bg-success',
      'mercado': 'bg-warning text-dark'
    };
    return classes[tipo] || 'bg-secondary';
  }
}
```

### Documents List Template

```html
<!-- documentos-list.component.html -->
<div class="documentos-page">
  <header class="documentos-page__header">
    <div>
      <h1 class="h3">Base de Conhecimento</h1>
      <p class="text-muted">
        {{ total() }} documentos | {{ totalChunks() }} chunks indexados
      </p>
    </div>
    <button class="btn btn-primary" (click)="abrirUploadModal()">
      <i class="bi bi-upload"></i>
      Upload
    </button>
  </header>

  <!-- Filters -->
  <div class="documentos-page__filters card">
    <div class="card-body">
      <div class="row g-3">
        <div class="col-md-3">
          <label class="form-label">Tipo</label>
          <select
            class="form-select"
            [(ngModel)]="filtroTipo"
            (ngModelChange)="onFiltroChange()">
            <option value="">Todos</option>
            @for (tipo of tiposDocumento; track tipo) {
              <option [value]="tipo">{{ tipo | titlecase }}</option>
            }
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label">Status</label>
          <select
            class="form-select"
            [(ngModel)]="filtroAtivo"
            (ngModelChange)="onFiltroChange()">
            <option [ngValue]="null">Todos</option>
            <option [ngValue]="true">Ativos</option>
            <option [ngValue]="false">Inativos</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label">Buscar</label>
          <input
            type="text"
            class="form-control"
            placeholder="Nome do documento..."
            [(ngModel)]="filtroBusca"
            (input)="onFiltroChange()">
        </div>
      </div>
    </div>
  </div>

  <!-- Table -->
  <div class="documentos-page__table card mt-3">
    @if (loading()) {
      <div class="card-body text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando...</span>
        </div>
      </div>
    } @else {
      <div class="table-responsive">
        <table class="table table-hover mb-0">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Tipo</th>
              <th>Versão</th>
              <th>Status</th>
              <th>Atualizado</th>
              <th class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (doc of documentos(); track doc.id) {
              <tr>
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-file-earmark-text text-muted"></i>
                    <div>
                      <strong>{{ doc.nome }}</strong>
                      @if (doc.tags.length > 0) {
                        <div class="small text-muted">
                          {{ doc.tags.join(', ') }}
                        </div>
                      }
                    </div>
                  </div>
                </td>
                <td>
                  <span class="badge" [class]="getTipoBadgeClass(doc.tipoDocumento)">
                    {{ doc.tipoDocumento }}
                  </span>
                </td>
                <td>v{{ doc.versao }}</td>
                <td>
                  @if (doc.ativo) {
                    <span class="badge bg-success">Ativo</span>
                  } @else {
                    <span class="badge bg-secondary">Inativo</span>
                  }
                </td>
                <td>{{ doc.dataUpload | date:'dd/MM/yyyy' }}</td>
                <td class="text-end">
                  <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-secondary" title="Editar">
                      <i class="bi bi-pencil"></i>
                    </button>
                    @if (doc.ativo) {
                      <button
                        class="btn btn-outline-danger"
                        title="Desativar"
                        (click)="desativarDocumento(doc)">
                        <i class="bi bi-trash"></i>
                      </button>
                    }
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="text-center text-muted py-4">
                  Nenhum documento encontrado
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  </div>

  <!-- Pagination -->
  @if (total() > pageSize()) {
    <nav class="mt-3">
      <!-- Pagination component -->
    </nav>
  }
</div>

<!-- Upload Modal -->
@if (showUploadModal()) {
  <app-documento-upload-modal
    (close)="fecharUploadModal()"
    (success)="onUploadSuccess()" />
}
```

### Upload Modal Component

```typescript
// documento-upload-modal.component.ts
@Component({
  selector: 'app-documento-upload-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './documento-upload-modal.component.html',
  styleUrl: './documento-upload-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocumentoUploadModalComponent {
  private readonly documentosService = inject(DocumentosService);

  close = output<void>();
  success = output<void>();

  arquivo = signal<File | null>(null);
  uploading = signal(false);
  error = signal<string | null>(null);

  tiposDocumento = ['anbima', 'cvm', 'interno', 'mercado'];
  tiposFundo = ['MULTIMERCADO', 'RENDA_FIXA', 'ACOES', 'CAMBIAL', 'FIDC'];
  etapasWizard = [
    { id: 1, label: 'Identificação' },
    { id: 2, label: 'Classificação' },
    { id: 3, label: 'Características' },
    { id: 4, label: 'Parâmetros Cota' },
    { id: 5, label: 'Taxas' },
    { id: 6, label: 'Prazos' },
    { id: 7, label: 'Classes' },
    { id: 8, label: 'Revisão' }
  ];

  form = {
    nome: '',
    tipoDocumento: 'interno',
    dataPublicacao: '',
    tags: '',
    tiposFundoSelecionados: [] as string[],
    etapasSelecionadas: [] as number[]
  };

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.arquivo.set(input.files[0]);
      // Auto-fill name from filename
      if (!this.form.nome) {
        this.form.nome = input.files[0].name.replace(/\.[^/.]+$/, '');
      }
    }
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files.length) {
      this.arquivo.set(event.dataTransfer.files[0]);
      if (!this.form.nome) {
        this.form.nome = event.dataTransfer.files[0].name.replace(/\.[^/.]+$/, '');
      }
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  submit(): void {
    if (!this.arquivo() || !this.form.nome || !this.form.tipoDocumento) {
      this.error.set('Preencha os campos obrigatórios');
      return;
    }

    this.uploading.set(true);
    this.error.set(null);

    const tags = this.form.tags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    this.documentosService.upload(this.arquivo()!, {
      nome: this.form.nome,
      tipoDocumento: this.form.tipoDocumento,
      dataPublicacao: this.form.dataPublicacao || undefined,
      tags: tags.length > 0 ? tags : undefined,
      tiposFundo: this.form.tiposFundoSelecionados.length > 0 ? this.form.tiposFundoSelecionados : undefined,
      etapasWizard: this.form.etapasSelecionadas.length > 0 ? this.form.etapasSelecionadas : undefined
    }).subscribe({
      next: () => {
        this.uploading.set(false);
        this.success.emit();
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set('Erro ao fazer upload do documento');
        console.error(err);
      }
    });
  }

  onClose(): void {
    this.close.emit();
  }
}
```

### Upload Modal Template

```html
<!-- documento-upload-modal.component.html -->
<div class="modal-backdrop" (click)="onClose()"></div>
<div class="modal d-block" tabindex="-1">
  <div class="modal-dialog modal-lg">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title">Upload de Documento</h5>
        <button type="button" class="btn-close" (click)="onClose()"></button>
      </div>

      <div class="modal-body">
        @if (error()) {
          <div class="alert alert-danger">{{ error() }}</div>
        }

        <!-- Drop zone -->
        <div
          class="upload-zone"
          [class.has-file]="arquivo()"
          (drop)="onDrop($event)"
          (dragover)="onDragOver($event)">
          @if (arquivo()) {
            <i class="bi bi-file-earmark-check text-success"></i>
            <p>{{ arquivo()!.name }}</p>
            <small class="text-muted">{{ (arquivo()!.size / 1024 / 1024).toFixed(2) }} MB</small>
          } @else {
            <i class="bi bi-cloud-upload"></i>
            <p>Arraste o arquivo aqui ou clique para selecionar</p>
            <small class="text-muted">PDF, DOCX, MD, TXT - Máx 20MB</small>
          }
          <input
            type="file"
            class="upload-zone__input"
            accept=".pdf,.docx,.md,.txt"
            (change)="onFileSelected($event)">
        </div>

        <!-- Form fields -->
        <div class="row g-3 mt-3">
          <div class="col-md-8">
            <label class="form-label">Nome do documento *</label>
            <input
              type="text"
              class="form-control"
              [(ngModel)]="form.nome"
              required>
          </div>
          <div class="col-md-4">
            <label class="form-label">Tipo *</label>
            <select class="form-select" [(ngModel)]="form.tipoDocumento">
              @for (tipo of tiposDocumento; track tipo) {
                <option [value]="tipo">{{ tipo | titlecase }}</option>
              }
            </select>
          </div>

          <div class="col-md-6">
            <label class="form-label">Data de publicação</label>
            <input type="date" class="form-control" [(ngModel)]="form.dataPublicacao">
          </div>
          <div class="col-md-6">
            <label class="form-label">Tags (separadas por vírgula)</label>
            <input
              type="text"
              class="form-control"
              placeholder="taxas, performance, benchmark"
              [(ngModel)]="form.tags">
          </div>

          <div class="col-12">
            <label class="form-label">Tipos de fundo aplicáveis</label>
            <div class="d-flex flex-wrap gap-2">
              @for (tipo of tiposFundo; track tipo) {
                <div class="form-check">
                  <input
                    type="checkbox"
                    class="form-check-input"
                    [id]="'tipo-' + tipo"
                    [value]="tipo"
                    [checked]="form.tiposFundoSelecionados.includes(tipo)"
                    (change)="toggleTipoFundo(tipo)">
                  <label class="form-check-label" [for]="'tipo-' + tipo">
                    {{ tipo }}
                  </label>
                </div>
              }
            </div>
          </div>

          <div class="col-12">
            <label class="form-label">Etapas do wizard relacionadas</label>
            <div class="d-flex flex-wrap gap-2">
              @for (etapa of etapasWizard; track etapa.id) {
                <div class="form-check">
                  <input
                    type="checkbox"
                    class="form-check-input"
                    [id]="'etapa-' + etapa.id"
                    [checked]="form.etapasSelecionadas.includes(etapa.id)"
                    (change)="toggleEtapa(etapa.id)">
                  <label class="form-check-label" [for]="'etapa-' + etapa.id">
                    {{ etapa.label }}
                  </label>
                </div>
              }
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" (click)="onClose()">
          Cancelar
        </button>
        <button
          type="button"
          class="btn btn-primary"
          [disabled]="uploading() || !arquivo()"
          (click)="submit()">
          @if (uploading()) {
            <span class="spinner-border spinner-border-sm me-1"></span>
          }
          Processar e Indexar
        </button>
      </div>
    </div>
  </div>
</div>
```

## Acceptance Criteria

- [ ] Documents list page with table view
- [ ] Filter by type, status, and search
- [ ] Upload modal with drag-and-drop
- [ ] File type validation (PDF, DOCX, MD, TXT)
- [ ] Metadata form (name, type, tags, fund types, wizard steps)
- [ ] Loading states during operations
- [ ] Error handling with user feedback
- [ ] Deactivate document functionality
- [ ] Responsive design

## Test Plan

> **Testing Directive**: Follow `docs/testing/angular-ui-testing-directive.md` for all component tests. Test behavior visible to users through DOM interactions and rendered output verification.

### Unit Tests

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { DocumentosListComponent } from './documentos-list.component';
import { DocumentoUploadModalComponent } from '../../components/documento-upload-modal/documento-upload-modal.component';
import { DocumentosService } from '../../services/documentos.service';

describe('DocumentosListComponent', () => {
  let fixture: ComponentFixture<DocumentosListComponent>;
  let mockDocumentosService: {
    listar: ReturnType<typeof vi.fn>;
    desativar: ReturnType<typeof vi.fn>;
  };

  const mockDocumentos = {
    documentos: [
      { id: '1', nome: 'CVM 175', tipoDocumento: 'cvm', versao: '1.0', ativo: true, tags: ['regulatório'], dataUpload: '2026-01-01' },
      { id: '2', nome: 'Manual ANBIMA', tipoDocumento: 'anbima', versao: '2.0', ativo: true, tags: ['manual'], dataUpload: '2026-01-10' }
    ],
    total: 2,
    totalChunks: 150
  };

  beforeEach(async () => {
    mockDocumentosService = {
      listar: vi.fn().mockReturnValue(of(mockDocumentos)),
      desativar: vi.fn().mockReturnValue(of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [DocumentosListComponent],
      providers: [
        { provide: DocumentosService, useValue: mockDocumentosService },
        provideHttpClient(),
        provideHttpClientTesting(),
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentosListComponent);
    fixture.detectChanges();
  });

  it('displays page header with document and chunk counts', () => {
    const header = fixture.nativeElement.querySelector('.documentos-page__header');
    expect(header.textContent).toContain('Base de Conhecimento');
    expect(header.textContent).toContain('2 documentos');
    expect(header.textContent).toContain('150 chunks');
  });

  it('displays documents in table rows', () => {
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('CVM 175');
    expect(rows[1].textContent).toContain('Manual ANBIMA');
  });

  it('displays document type badges with correct styling', () => {
    const badges = fixture.nativeElement.querySelectorAll('tbody .badge');
    expect(badges[0].textContent).toContain('cvm');
    expect(badges[0].classList.contains('bg-primary')).toBe(true);
    expect(badges[1].textContent).toContain('anbima');
    expect(badges[1].classList.contains('bg-info')).toBe(true);
  });

  it('displays active/inactive status badges', () => {
    const statusBadges = fixture.nativeElement.querySelectorAll('tbody .badge.bg-success');
    expect(statusBadges.length).toBe(2);
    expect(statusBadges[0].textContent).toContain('Ativo');
  });

  it('filters documents when type select changed', async () => {
    const typeSelect = fixture.nativeElement.querySelector('select.form-select');
    typeSelect.value = 'cvm';
    typeSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockDocumentosService.listar).toHaveBeenCalledWith(
      expect.objectContaining({ tipoDocumento: 'cvm' })
    );
  });

  it('filters documents when search input changed', async () => {
    const searchInput = fixture.nativeElement.querySelector('input[type="text"]');
    searchInput.value = 'CVM';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockDocumentosService.listar).toHaveBeenCalledWith(
      expect.objectContaining({ busca: 'CVM' })
    );
  });

  it('shows loading spinner while fetching documents', () => {
    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('.spinner-border');
    expect(spinner).toBeTruthy();
  });

  it('shows empty state when no documents found', () => {
    mockDocumentosService.listar.mockReturnValue(of({ documentos: [], total: 0, totalChunks: 0 }));
    fixture.componentInstance.carregarDocumentos();
    fixture.detectChanges();

    const emptyRow = fixture.nativeElement.querySelector('tbody td[colspan]');
    expect(emptyRow.textContent).toContain('Nenhum documento encontrado');
  });

  it('opens upload modal when upload button clicked', () => {
    const uploadBtn = fixture.nativeElement.querySelector('.documentos-page__header .btn-primary');
    uploadBtn.click();
    fixture.detectChanges();

    const modal = fixture.nativeElement.querySelector('app-documento-upload-modal');
    expect(modal).toBeTruthy();
  });

  it('shows confirmation dialog before deactivating document', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const deactivateBtn = fixture.nativeElement.querySelector('.btn-outline-danger');
    deactivateBtn.click();

    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('Desativar documento'));
    confirmSpy.mockRestore();
  });

  it('calls service to deactivate document when confirmed', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const deactivateBtn = fixture.nativeElement.querySelector('.btn-outline-danger');
    deactivateBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockDocumentosService.desativar).toHaveBeenCalledWith('1');
  });
});

describe('DocumentoUploadModalComponent', () => {
  let fixture: ComponentFixture<DocumentoUploadModalComponent>;
  let mockDocumentosService: {
    upload: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockDocumentosService = {
      upload: vi.fn().mockReturnValue(of('doc-id-123'))
    };

    await TestBed.configureTestingModule({
      imports: [DocumentoUploadModalComponent],
      providers: [
        { provide: DocumentosService, useValue: mockDocumentosService },
        provideHttpClient(),
        provideHttpClientTesting(),
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentoUploadModalComponent);
    fixture.detectChanges();
  });

  it('displays modal with upload form', () => {
    const modal = fixture.nativeElement.querySelector('.modal');
    const title = fixture.nativeElement.querySelector('.modal-title');

    expect(modal).toBeTruthy();
    expect(title.textContent).toContain('Upload de Documento');
  });

  it('displays drag-and-drop zone with instructions', () => {
    const dropZone = fixture.nativeElement.querySelector('.upload-zone');
    expect(dropZone).toBeTruthy();
    expect(dropZone.textContent).toContain('Arraste o arquivo');
    expect(dropZone.textContent).toContain('PDF, DOCX, MD, TXT');
  });

  it('shows file name after file selected', () => {
    const file = new File(['content'], 'test-doc.pdf', { type: 'application/pdf' });
    fixture.componentInstance.arquivo.set(file);
    fixture.detectChanges();

    const dropZone = fixture.nativeElement.querySelector('.upload-zone');
    expect(dropZone.textContent).toContain('test-doc.pdf');
  });

  it('auto-fills document name from filename', () => {
    const file = new File(['content'], 'CVM-175-Atualizado.pdf', { type: 'application/pdf' });
    const input = fixture.nativeElement.querySelector('.upload-zone__input');

    // Simulate file selection
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.componentInstance.form.nome).toBe('CVM-175-Atualizado');
  });

  it('displays form fields for document metadata', () => {
    const nameInput = fixture.nativeElement.querySelector('input[type="text"]');
    const typeSelect = fixture.nativeElement.querySelector('select');
    const dateInput = fixture.nativeElement.querySelector('input[type="date"]');

    expect(nameInput).toBeTruthy();
    expect(typeSelect).toBeTruthy();
    expect(dateInput).toBeTruthy();
  });

  it('displays fund type checkboxes', () => {
    const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
    const labels = Array.from(checkboxes).map((cb: HTMLInputElement) =>
      fixture.nativeElement.querySelector(`label[for="${cb.id}"]`)?.textContent
    );

    expect(labels).toContain('MULTIMERCADO');
    expect(labels).toContain('RENDA_FIXA');
  });

  it('shows validation error when submitting without file', () => {
    const submitBtn = fixture.nativeElement.querySelector('.modal-footer .btn-primary');
    submitBtn.click();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('.alert-danger');
    expect(error.textContent).toContain('obrigatórios');
  });

  it('disables submit button while uploading', () => {
    fixture.componentInstance.uploading.set(true);
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector('.modal-footer .btn-primary');
    expect(submitBtn.disabled).toBe(true);
  });

  it('shows loading spinner during upload', () => {
    fixture.componentInstance.uploading.set(true);
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('.spinner-border');
    expect(spinner).toBeTruthy();
  });

  it('emits close event when cancel button clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.close, 'emit');
    const cancelBtn = fixture.nativeElement.querySelector('.btn-outline-secondary');
    cancelBtn.click();

    expect(emitSpy).toHaveBeenCalled();
  });

  it('emits close event when backdrop clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.close, 'emit');
    const backdrop = fixture.nativeElement.querySelector('.modal-backdrop');
    backdrop.click();

    expect(emitSpy).toHaveBeenCalled();
  });

  it('emits success event after successful upload', async () => {
    const successSpy = vi.spyOn(fixture.componentInstance.success, 'emit');
    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
    fixture.componentInstance.arquivo.set(file);
    fixture.componentInstance.form.nome = 'Test Document';
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector('.modal-footer .btn-primary');
    submitBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockDocumentosService.upload).toHaveBeenCalled();
    expect(successSpy).toHaveBeenCalled();
  });

  it('displays error message when upload fails', async () => {
    mockDocumentosService.upload.mockReturnValue(throwError(() => new Error('Upload failed')));
    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
    fixture.componentInstance.arquivo.set(file);
    fixture.componentInstance.form.nome = 'Test Document';
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector('.modal-footer .btn-primary');
    submitBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('.alert-danger');
    expect(error.textContent).toContain('Erro ao fazer upload');
  });

  it('parses comma-separated tags into array', async () => {
    const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
    fixture.componentInstance.arquivo.set(file);
    fixture.componentInstance.form.nome = 'Test Document';
    fixture.componentInstance.form.tags = 'tag1, tag2, tag3';
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector('.modal-footer .btn-primary');
    submitBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockDocumentosService.upload).toHaveBeenCalledWith(
      file,
      expect.objectContaining({ tags: ['tag1', 'tag2', 'tag3'] })
    );
  });
});
```

### Manual Testing

1. Navigate to admin/conhecimento
2. Verify documents list loads
3. Filter by type - verify results
4. Click Upload - verify modal opens
5. Drag file to drop zone
6. Fill form and submit
7. Verify new document in list
8. Deactivate a document

## Dependencies

- Slice 14: Document Upload API

## Estimated Effort

Medium-Large - Multiple components, forms, modals
