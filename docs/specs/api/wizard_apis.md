# Wizard de Cadastro de Fundos - APIs Requirements

This document specifies all fields in the fund registration wizard that require server data (APIs).

**Last Validation**: 2026-01-19

---

## Overview

| Step | Server-Dependent Fields | Spec Status | API Status |
|------|------------------------|-------------|------------|
| 1. Identificacao | CNPJ (async validation) | Implemented | ✅ Implemented (route mismatch) |
| 2. Classificacao | Classificacao ANBIMA | Implemented | ✅ Implemented (param name mismatch) |
| 3. Caracteristicas | None | N/A | N/A |
| 4. Parametros Cota | None (local typeahead) | N/A | N/A |
| 5. Taxas | Benchmark/Indexador | Implemented | ✅ Implemented (route mismatch) |
| 6. Prazos | None | N/A | N/A |
| 7. Classes | None | N/A | N/A |
| 7.1. Parametros FIDC | None | N/A | N/A |
| 8. Vinculos | Instituicoes search | Mock (needs API) | ✅ Implemented (different contract) |
| 9. Documentos | File persistence (IndexedDB) | Implemented | N/A (client-side) |
| 10. Revisao | Fund submission | TODO | ✅ Implemented |

---

## Step 1: Identificacao

### Field: `cnpj` (Async Validator)

**Purpose:** Validate that CNPJ is not already registered for another fund.

**Implementation:**
- Service: `CnpjUniqueValidatorService` (`shared/validators/cnpj-unique.validator.ts`)
- API Client: `FundoWizardService.verificarCnpj(cnpj)`
- Endpoint: `FundosClient.verificarCnpjDisponivel(cnpj)`

### API Validation Results

| Aspect | Spec | Actual (.NET) | Status |
|--------|------|---------------|--------|
| Route | `GET /api/v1/fundos/cnpj/{cnpj}/disponivel` | `GET /api/v1/fundos/verificar-cnpj/{cnpj}` | ⚠️ Mismatch |
| File | - | `FundosEndpoints.cs:43` | - |

**Spec Request:**
```typescript
GET /api/v1/fundos/cnpj/{cnpj}/disponivel
```

**Actual Request (.NET):**
```typescript
GET /api/v1/fundos/verificar-cnpj/{cnpj}
```

**Spec Response:**
```typescript
interface CnpjVerificationResponse {
  disponivel: boolean;
  fundoId?: string;       // ID of existing fund (if duplicate)
  nomeFantasia?: string;  // Name of existing fund (if duplicate)
}
```

**Actual Response (.NET):**
```typescript
interface CnpjDisponibilidadeResponseDto {
  cnpj: string;           // The CNPJ being verified
  disponivel: boolean;    // Whether it's available
  cnpjValido: boolean;    // Whether CNPJ format is valid
  mensagem?: string;      // Optional message
}
```

**Differences:**
- ❌ Route uses `verificar-cnpj` instead of `cnpj/{cnpj}/disponivel`
- ❌ Missing `fundoId` field (ID of existing fund when duplicate)
- ❌ Missing `nomeFantasia` field (name of existing fund when duplicate)
- ✅ Added `cnpj` echo field
- ✅ Added `cnpjValido` format validation

**Action Required:** Update NSwag client or UI code to use the correct route. Consider adding `fundoId` and `nomeFantasia` to API response for better UX.

**Behavior:**
- Debounce: 500ms before API call
- Triggers on blur/change when CNPJ is valid format (14 digits)
- Fail-open: On API error, validation passes to allow form submission
- Error message displayed: "CNPJ ja cadastrado para o fundo {nomeFantasia}"

---

## Step 2: Classificacao

### Field: `classificacaoAnbima` (Dynamic Dropdown)

**Purpose:** Load ANBIMA sub-classifications based on selected CVM classification.

**Implementation:**
- Service: `ParametrosService` (`services/parametros.ts`)
- API Client: `ParametrosClient.listarClassificacoesAnbima(classificacaoCvm)`

### API Validation Results

| Aspect | Spec | Actual (.NET) | Status |
|--------|------|---------------|--------|
| Route | `GET /api/v1/parametros/classificacoes-anbima` | `GET /api/v1/parametros/classificacoes-anbima` | ✅ Match |
| File | - | `ClassificacoesAnbimaEndpoints.cs:17` | - |

**Spec Request:**
```typescript
GET /api/v1/parametros/classificacoes-anbima?classificacaoCvm={cvmValue}
```

**Actual Request (.NET):**
```typescript
GET /api/v1/parametros/classificacoes-anbima?classificacao_cvm={cvmValue}&nivel1={nivel1}&ativo={ativo}
```

**Spec Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `classificacaoCvm` | `ClassificacaoCvm` | Yes | CVM classification enum value |

**Actual Parameters (.NET):**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `classificacao_cvm` | `string` | No | - | CVM classification filter (snake_case!) |
| `nivel1` | `string` | No | - | Filter by level 1 |
| `ativo` | `boolean` | No | `true` | Filter active only |

**Spec Response:**
```typescript
interface ClassificacaoAnbimaResponse {
  items: ClassificacaoAnbimaOption[];
  total: number;
}

interface ClassificacaoAnbimaOption {
  codigo: string;       // e.g., "RF_DI_SOBERANO"
  nivel2: string;       // e.g., "Renda Fixa"
  nivel3: string;       // e.g., "Indexados"
  descricao?: string;   // Full description
}
```

**Actual Response (.NET):**
```typescript
interface ListarClassificacoesAnbimaResponse {
  items: ClassificacaoAnbimaDto[];
  total: number;
  classificacaoCvmFiltrada?: string;  // Echo of applied filter
  mensagem?: string;                   // Optional message
}

interface ClassificacaoAnbimaDto {
  id: number;               // Database ID
  codigo: string;           // e.g., "RF_DI_SOBERANO"
  nome: string;             // Short name
  nivel1: string;           // Level 1 category
  nivel2: string;           // Level 2 category
  nivel3?: string;          // Level 3 category (optional)
  classificacaoCvm: string; // Associated CVM classification
  descricao?: string;       // Full description
  nomeCompleto: string;     // Full hierarchical name
}
```

**Differences:**
- ⚠️ Parameter name: `classificacaoCvm` (camelCase) vs `classificacao_cvm` (snake_case)
- ✅ Additional fields in response: `id`, `nome`, `nivel1`, `classificacaoCvm`, `nomeCompleto`
- ✅ Additional response metadata: `classificacaoCvmFiltrada`, `mensagem`

**Additional Endpoints Available:**
- `GET /api/v1/parametros/classificacoes-anbima/{codigo}` - Get by code
- `GET /api/v1/parametros/classificacoes-anbima/niveis` - Get hierarchical levels
- `GET /api/v1/parametros/classificacoes-anbima/verificar` - Verify compatibility

**Behavior:**
- Triggered when `classificacaoCvm` field value changes
- Loading state: `loadingAnbima` signal shows spinner
- Disabled state: `anbimaDisabled` when no CVM selected or CVM doesn't have ANBIMA options
- Message: "Esta classificacao CVM nao possui subclassificacoes ANBIMA" for unsupported CVM types

**CVM classifications with ANBIMA options:**
- `RENDA_FIXA`
- `ACOES`
- `MULTIMERCADO`
- `CAMBIAL`

---

## Step 5: Taxas

### Field: `benchmarkId` (Searchable Dropdown)

**Purpose:** Select benchmark indexador for performance fee calculation.

**Condition:** Only shown when `tipoTaxa === TipoTaxa.PERFORMANCE`

**Implementation:**
- Service: `IndexadorService` (`services/indexador.ts`)
- API Client: `IndexadoresClient.getAllIndexadores(...)`

### API Validation Results

| Aspect | Spec | Actual (.NET) | Status |
|--------|------|---------------|--------|
| Route | `GET /api/v1/indexadores` | `GET /api/indexadores` | ⚠️ Missing /v1 |
| File | - | `IndexadoresEndpoints.cs:23` | - |

**Spec Request:**
```typescript
GET /api/v1/indexadores?limit=50&offset=0&sortBy=codigo&sortDirection=asc&ativo=true&filter={searchTerm}
```

**Actual Request (.NET):**
```typescript
GET /api/indexadores?limit=50&offset=0&sortBy=codigo&sortDirection=asc&ativo=true&filter={searchTerm}
```

**Spec Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `limit` | `number` | No | 50 | Page size |
| `offset` | `number` | No | 0 | Page offset |
| `sortBy` | `string` | No | `codigo` | Sort field |
| `sortDirection` | `'asc' \| 'desc'` | No | `asc` | Sort direction |
| `filter` | `string` | No | - | Search term |
| `ativo` | `boolean` | No | `true` | Filter active only |
| `tipo` | `TipoIndexador` | No | - | Filter by type |
| `periodicidade` | `Periodicidade` | No | - | Filter by periodicity |
| `fonte` | `string` | No | - | Filter by source |

**Actual Parameters (.NET):**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `limit` | `number` | No | - | Page size |
| `offset` | `number` | No | - | Page offset |
| `sortBy` | `string` | No | - | Sort field |
| `sortDirection` | `string` | No | - | Sort direction |
| `filter` | `string` | No | - | Search term |
| `tipo` | `IndexadorTipo` | No | - | Filter by type |
| `periodicidade` | `Periodicidade` | No | - | Filter by periodicity |
| `fonte` | `string` | No | - | Filter by source |
| `ativo` | `boolean` | No | - | Filter active only |
| `importacaoAutomatica` | `boolean` | No | - | Filter by automatic import |

**Spec Response:**
```typescript
interface PaginatedResponse<Indexador> {
  items: Indexador[];
  totalCount: number;
  limit: number;
  offset: number;
}

interface Indexador {
  id: number;
  codigo: string;      // e.g., "CDI", "IPCA", "IBOVESPA"
  nome: string;        // Full name
  tipo: TipoIndexador;
  periodicidade: Periodicidade;
  fonte: string;
  ativo: boolean;
  // ... other fields
}
```

**Actual Response (.NET):**
```typescript
interface PagedResult<IndexadorDto> {
  items: IndexadorDto[];
  totalCount: number;
  limit: number;
  offset: number;
}

interface IndexadorDto {
  id: number;
  codigo: string;
  nome: string;
  tipo: IndexadorTipo;
  tipoDescricao: string;         // Human-readable type
  fonte?: string;
  periodicidade: Periodicidade;
  periodicidadeDescricao: string; // Human-readable periodicity
  fatorAcumulado?: number;
  dataBase?: string;              // ISO date
  urlFonte?: string;
  importacaoAutomatica: boolean;
  ativo: boolean;
  createdAt: string;              // ISO datetime
  updatedAt?: string;             // ISO datetime
  ultimoValor?: number;           // Last historical value
  ultimaData?: string;            // Last historical date
  historicoCount: number;         // Count of historical records
}
```

**Differences:**
- ⚠️ Route: Missing `/v1` version prefix
- ✅ Parameters match (additional: `importacaoAutomatica`)
- ✅ Response has additional useful fields: `tipoDescricao`, `periodicidadeDescricao`, `ultimoValor`, `ultimaData`, `historicoCount`

**Behavior:**
- Initial load: Fetches first 50 active indexadores sorted by codigo
- Search: Debounced 300ms with `distinctUntilChanged`
- Loading state: `searchingIndexadores` signal
- Display format: `{codigo} - {nome}`
- Required when `tipoTaxa === PERFORMANCE`

---

## Step 8: Vinculos

### Field: `searchTerm` (Autocomplete)

**Purpose:** Search for financial institutions to link with the fund.

**Status:** ✅ **API Implemented** (previously marked as Mock)

**Implementation:**
- Service: `InstituicoesService` (`services/instituicoes-service.ts`)
- API Client: `InstituicoesClient.getAll(...)`

### API Validation Results

| Aspect | Spec | Actual (.NET) | Status |
|--------|------|---------------|--------|
| Route | `GET /api/v1/instituicoes/search` | `GET /api/v1/instituicoes` | ⚠️ Different |
| File | - | `InstituicoesEndpoints.cs:20` | - |

**Spec Request:**
```typescript
GET /api/v1/instituicoes/search?term={searchTerm}&tipoVinculo={tipoVinculo}&limit=10
```

**Actual Request (.NET):**
```typescript
GET /api/v1/instituicoes?search={searchTerm}&ativo={ativo}&limit={limit}&offset={offset}&sortBy={sortBy}&sortDirection={sortDirection}
```

**Spec Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `term` | `string` | Yes | Search term (min 3 chars) |
| `tipoVinculo` | `TipoVinculo` | No | Filter by vinculo type |
| `limit` | `number` | No | Max results (default: 10) |

**Actual Parameters (.NET):**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `search` | `string` | No | - | Search term |
| `ativo` | `boolean` | No | - | Filter active only |
| `limit` | `number` | No | - | Page size |
| `offset` | `number` | No | - | Page offset |
| `sortBy` | `string` | No | - | Sort field |
| `sortDirection` | `string` | No | - | Sort direction |

**Spec Response:**
```typescript
interface InstituicaoAutocompleteItem {
  id: string;           // UUID
  cnpj: string;         // Unformatted (14 digits)
  cnpjFormatado: string; // Formatted XX.XXX.XXX/XXXX-XX
  razaoSocial: string;
  nomeFantasia?: string;
  displayName?: string;  // Combined display name
}
```

**Actual Response (.NET):**
```typescript
interface PagedResult<InstituicaoDto> {
  items: InstituicaoDto[];
  totalCount: number;
  limit: number;
  offset: number;
}

interface InstituicaoDto {
  id: number;              // Integer ID (not UUID!)
  cnpj: string;            // 14 digits
  razaoSocial: string;
  nomeFantasia?: string;
  ativo: boolean;
  createdAt: string;       // ISO datetime
  updatedAt?: string;      // ISO datetime
}
```

**Differences:**
- ⚠️ Route: Uses general list endpoint with `search` param, not dedicated `/search` endpoint
- ⚠️ Parameter: `term` → `search`
- ❌ Missing parameter: `tipoVinculo` filter
- ⚠️ ID type: `number` (int) instead of `string` (UUID)
- ❌ Missing field: `cnpjFormatado` (formatted CNPJ)
- ❌ Missing field: `displayName` (combined display)

**Action Required:**
1. UI should format CNPJ client-side
2. UI should build `displayName` client-side
3. Consider if `tipoVinculo` filter is needed on backend

**Create Institution Endpoint:**

**Spec:**
```typescript
POST /api/v1/instituicoes
{
  cnpj: string;
  razaoSocial: string;
  nomeFantasia?: string;
}
```

**Actual (.NET):**
```typescript
POST /api/v1/instituicoes
{
  cnpj: string;           // 14 digits, validated
  razaoSocial: string;    // Max 200 chars
  nomeFantasia?: string;  // Max 100 chars
  ativo?: boolean;        // Default: true
}
```

**Status:** ✅ Implemented (matches spec with additional `ativo` field)

**Behavior:**
- Minimum search length: 3 characters
- Debounce: 300ms
- Maximum results: 10
- Search by: CNPJ (numeric) or name (razaoSocial/nomeFantasia)
- Loading state: `autocompleteLoading` per vinculo index
- Visibility: `autocompleteVisible` per vinculo index

---

## Step 9: Documentos

### File Persistence (IndexedDB)

**Purpose:** Store uploaded files locally before submission.

**Implementation:**
- Service: `WizardPersistenceService` (`wizard/services/wizard-persistence.service.ts`)
- Storage: IndexedDB via Dexie

**Methods:**
```typescript
// Save file to IndexedDB
saveFile(
  draftId: string,
  stepKey: string,
  file: File,
  tempId: string,
  metadata: Record<string, any>
): Promise<void>

// Load files from IndexedDB
loadFiles(
  draftId: string,
  stepKey: string
): Promise<StoredFile[]>

// Delete file by temp ID
deleteFileByTempId(
  draftId: string,
  tempId: string
): Promise<void>
```

**File Constraints:**
- Allowed extensions: `.pdf`, `.doc`, `.docx`
- Allowed MIME types: `application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
- Max file size: 5MB

---

## Step 10: Revisao (Submission)

### Fund Submission

**Purpose:** Submit wizard data to create the fund.

**Status:** ✅ **Implemented** (previously marked as TODO)

**Implementation:**
- Component: `RevisaoStep` (`wizard/steps/revisao-step/revisao-step.ts`)
- API Client: `FundosClient.createWizard(dto)`
- File: `FundosEndpoints.cs:53`

### API Validation Results

| Aspect | Spec | Actual (.NET) | Status |
|--------|------|---------------|--------|
| Route | `POST /api/v1/fundos/wizard` | `POST /api/v1/fundos/wizard` | ✅ Match |
| File | - | `FundosEndpoints.cs:53` | - |

**Spec Request:**
```typescript
POST /api/v1/fundos/wizard
Content-Type: application/json

{
  identificacao: IdentificacaoFormData;
  classificacao: ClassificacaoFormData;
  caracteristicas: CaracteristicasFormData;
  parametrosCota: ParametrosCotaFormData;
  taxas: FundoTaxa[];
  prazos: FundoPrazo[];
  classes: FundoClasse[];
  vinculos: VinculoFormData[];
  documentosTempIds: string[];  // References to files in IndexedDB
}
```

**Actual Request (.NET):**
```typescript
POST /api/v1/fundos/wizard
Content-Type: application/json

interface FundoWizardRequestDto {
  identificacao: WizardIdentificacaoDto;      // Required
  classificacao: WizardClassificacaoDto;      // Required
  caracteristicas: WizardCaracteristicasDto;  // Required
  parametrosCota: WizardParametrosCotaDto;    // Required
  taxas: WizardTaxaDto[];                     // Required, min 1
  prazos: WizardPrazoDto[];                   // Required, min 1
  vinculos: WizardVinculoDto[];               // Required, min 1
  classes?: WizardClasseDto[];                // Optional (required for FIDC)
  parametrosFidc?: WizardParametrosFidcDto;   // Optional (required for FIDC)
  rascunhoId?: string;                        // UUID - for draft cleanup
  documentosTempIds?: string[];               // UUID[] - file references
}
```

**Spec Response:**
```typescript
interface SubmissionResult {
  success: boolean;
  fundoId?: string;          // Created fund ID
  cnpj?: string;             // Fund CNPJ
  nomeFantasia?: string;     // Fund name
  error?: string;            // Error message
  fieldErrors?: Array<{      // Field-level validation errors
    field: string;
    message: string;
  }>;
  duplicateFundoId?: string; // If 409 conflict (CNPJ duplicate)
}
```

**Actual Response (.NET):**
```typescript
// Success (201 Created)
interface FundoWizardResponseDto {
  id: string;              // UUID - Created fund ID
  cnpj: string;            // Fund CNPJ (formatted)
  razaoSocial: string;     // Fund legal name
  nomeFantasia?: string;   // Fund trade name
  tipoFundo: TipoFundo;    // Fund type enum
  situacao: SituacaoFundo; // Always "EmConstituicao" for new funds
  createdAt: string;       // ISO datetime
}

// Error (400 Bad Request) - Validation errors in standard ProblemDetails format
// Error (409 Conflict) - CNPJ already exists
```

**Differences:**
- ⚠️ Response structure: API returns fund data directly, not wrapped in `{ success, fundoId, ... }`
- ⚠️ Error handling: Uses standard ASP.NET ProblemDetails, not custom `fieldErrors` array
- ✅ `documentosTempIds` type matches (UUID strings)
- ✅ Additional request fields: `rascunhoId`, `parametrosFidc`

**Action Required:** UI needs to adapt to actual response format. Map `id` → `fundoId`, handle errors via HTTP status codes.

**HTTP Status Codes:**
| Code | Description |
|------|-------------|
| `201` | Created - Fund created successfully |
| `400` | Bad Request - Validation errors (ProblemDetails with errors object) |
| `409` | Conflict - CNPJ already exists |

**Post-Submission:**
- On success: Delete draft from IndexedDB
- On success: Show success modal with options to view fund or register another
- On error: Show error modal with retry option

---

## Summary of Required APIs

### Implemented (Using Generated API Client)

| Endpoint | Method | Purpose | Service | Validation Status |
|----------|--------|---------|---------|-------------------|
| `/api/v1/fundos/verificar-cnpj/{cnpj}` | GET | CNPJ validation | `FundoWizardService` | ⚠️ Route differs from spec |
| `/api/v1/parametros/classificacoes-anbima` | GET | ANBIMA classifications | `ParametrosService` | ⚠️ Param name differs |
| `/api/indexadores` | GET | Indexadores search | `IndexadorService` | ⚠️ Missing /v1 prefix |
| `/api/v1/instituicoes` | GET | Institution search | `InstituicoesService` | ⚠️ Different contract |
| `/api/v1/instituicoes` | POST | Create institution | `InstituicoesService` | ✅ Matches |
| `/api/v1/fundos/wizard` | POST | Submit wizard | `FundosClient` | ✅ Implemented |

### Action Items

| Priority | Issue | Resolution |
|----------|-------|------------|
| High | CNPJ route mismatch | Update UI to use `/verificar-cnpj/` route |
| High | Wizard submission response mapping | Update UI to handle new response format |
| Medium | Indexadores missing /v1 | Add /v1 to route or update UI |
| Medium | ANBIMA param snake_case | Update UI param name to `classificacao_cvm` |
| Low | InstituicaoDto missing formatted fields | Format CNPJ and build displayName client-side |
| Low | CNPJ response missing fundoId/nomeFantasia | Consider API enhancement for better UX |

---

## API Client Configuration

All API calls use the NSwag-generated TypeScript client from `@core-ledger/api-client`:

```typescript
// Import clients
import { FundosClient, ParametrosClient, IndexadoresClient, InstituicoesClient } from '@core-ledger/api-client';

// Via ApiClientService facade
@Injectable({ providedIn: 'root' })
export class ApiClientService {
  readonly fundos = inject(FundosClient);
  readonly parametros = inject(ParametrosClient);
  readonly indexadores = inject(IndexadoresClient);
  readonly instituicoes = inject(InstituicoesClient);
  // ...
}
```

**Base URL:** Configured via `API_BASE_URL` token (default: empty, uses proxy `/api/**` → `localhost:5071`)
