# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Core Ledger UI is a fund accounting ABOR (Accounting Book of Records) application built with Angular 21. It provides fund registration (cadastro), calendar management, indexers/indices tracking, and administrative features for the Brazilian investment fund market.

The application uses modern Angular patterns with standalone components, signals for state management, OnPush change detection, and Auth0 OIDC authentication. API integration uses NSwag-generated TypeScript clients from `@core-ledger/api-client`.

## Development Commands

### Development Server

The application supports multiple development modes:

**Default Mode (No Authentication):**
```bash
nx serve core-ledger-ui
# or
npm start
```
Uses `local-noauth` configuration with mock authentication and mock API. Ideal for offline development.

**Authenticated Mode (Auth0):**
```bash
npm run start:auth
# or
nx serve core-ledger-ui -c local-auth
```
Uses `local-auth` configuration with real Auth0 OIDC authentication and mock API.

Application runs at http://localhost:4200/

### Testing
```bash
nx test core-ledger-ui    # Run all tests with Vitest
npm test                  # Same as above
```

### Building
```bash
nx build core-ledger-ui                        # Development build
nx build core-ledger-ui --configuration production   # Production build
```

### Code Generation
```bash
ng generate component features/my-feature/my-component
ng generate service services/my-service
ng generate directive directives/my-directive
```

## Architecture

### Routing & Lazy Loading

Top-level routes in `src/app/app.routes.ts`:

```typescript
routes: [
  { path: 'login', loadComponent: Login },
  { path: '', redirectTo: '/dashboard' },
  { path: 'dashboard', loadComponent: Dashboard },
  { path: 'admin', loadChildren: ADMIN_ROUTES },
  { path: 'profile', loadComponent: Profile },
  { path: 'cadastro', loadChildren: CADASTRO_ROUTES },
  { path: '**', redirectTo: '/login' }
]
```

Route data includes `breadcrumb` property used by `BreadCrumbService` for navigation breadcrumbs.

### API Integration

API calls are proxied through `src/proxy.conf.json`:
- `/api/**` → `http://localhost:5071` (REST API)
- `/hubs/**` → `http://localhost:5071` (SignalR WebSocket)

**NSwag-Generated API Clients:**

The app uses auto-generated TypeScript clients from `@core-ledger/api-client`:

```typescript
import { FundosClient, IndexadoresClient, CalendárioClient } from '@core-ledger/api-client';

@Injectable({ providedIn: 'root' })
export class MyService {
  private readonly fundosClient = inject(FundosClient);

  getFundos() {
    return this.fundosClient.getAllFundos();
  }
}
```

**ApiClientService Facade:**

For convenience, there's a facade service at `src/app/api/api-client.service.ts`:

```typescript
@Injectable({ providedIn: 'root' })
export class ApiClientService {
  readonly fundos = inject(FundosClient);
  readonly indexadores = inject(IndexadoresClient);
  readonly calendario = inject(CalendárioClient);
  // ... all clients exposed as properties
}
```

**API_BASE_URL Token:**

The base URL is provided via `API_BASE_URL` token in `app.config.ts` (default: empty string, uses proxy).

### Services

Global singleton services in `src/app/services/`:

| Service | Purpose |
|---------|---------|
| `ToastService` | Global toast notifications (success/warning/error/info) |
| `BreadCrumbService` | Automatic breadcrumb generation from route data |
| `ThemeService` | Dark/light theme management with localStorage |
| `UserService` | User data management |
| `MenuService` | Navigation menu state |
| `LoggerService` | Structured logging with context |
| `CalendarioService` | Calendar/holiday management |
| `IndexadorService` | Index/indexer operations |
| `FundoWizardService` | Fund wizard state management |
| `InstituicoesService` | Institution lookup |
| `ParametrosService` | System parameters |
| `DeadlineService` | Deadline calculations |
| `KeyboardShortcutsService` | Global keyboard shortcuts |
| `NotificationHubService` | SignalR real-time notifications |
| `MockNotificationHubService` | Mock SignalR for development |

### SignalR Integration

Real-time notifications via SignalR:

```typescript
// NotificationHubService connects to /hubs/notifications
// MockNotificationHubService provides offline development support

// Environment configuration (environment.local-noauth.ts):
signalr: {
  useMock: true  // Use mock service
}
```

Production file replacement ensures mock service is not used in production builds.

### State Management

**Service-Level State (Signal Pattern):**
```typescript
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _currentTheme = signal<'light' | 'dark'>('dark');
  readonly currentTheme = this._currentTheme.asReadonly();
  readonly isDarkMode = computed(() => this._currentTheme() === 'dark');
}
```

**Store Pattern (@ngrx/signals):**
```typescript
export const FundsStore = createPaginatedSearchStore({
  storageKey: 'funds-search',
  initialSort: { column: 'name', direction: 'asc' },
  defaultPageSize: 15,
});
```

### Features Structure

```
src/app/features/
├── admin/                    # Administrative functions
│   └── admin.routes.ts
├── cadastro/                 # Main registration features
│   ├── cadastro.routes.ts
│   ├── calendario/           # Calendar/holiday management
│   │   ├── calendario-list/
│   │   ├── calendario-form/
│   │   └── calendario-store.ts
│   ├── fundos/               # Fund management
│   │   └── wizard/           # Multi-step fund registration wizard
│   │       ├── components/   # Wizard step components
│   │       ├── guards/       # Step navigation guards
│   │       ├── models/       # Wizard data models
│   │       ├── services/     # Wizard services
│   │       └── steps/        # Individual wizard steps
│   └── indexadores/          # Index/indexer management
│       ├── indexador-list/
│       ├── indexador-detail/
│       ├── indexador-form/
│       └── indexador-history/
├── cadastros/                # Additional registration features
│   └── fundos/
├── dashboard/                # Main dashboard
├── login/                    # Authentication
└── profile/                  # User profile
```

### Models

TypeScript interfaces in `src/app/models/`:

| Model | Purpose |
|-------|---------|
| `calendario.model.ts` | Calendar/holiday types |
| `deadline.model.ts` | Deadline/prazo types |
| `indexador.model.ts` | Index/indexer types |
| `notification.model.ts` | SignalR notification types |
| `menu-item.model.ts` | Navigation menu types |
| `user.model.ts` | User profile types |

### Directives

Custom directives in `src/app/directives/`:

| Directive | Purpose |
|-----------|---------|
| `sortable.directive.ts` | Table column sorting |
| `only-numbers.directive.ts` | Numeric input restriction |
| `cnpj-mask.directive.ts` | Brazilian CNPJ formatting |
| `currency-mask.directive.ts` | Currency input formatting |

### Layout Components

Core layout components in `src/app/layout/`:

| Component | Purpose |
|-----------|---------|
| `sidenav/` | Main navigation sidebar |
| `breadcrumb/` | Breadcrumb navigation |
| `page-header/` | Consistent page headers |
| `user-profile/` | User profile display |
| `toasts-container/` | Toast notification display |
| `deadline-ticker/` | Deadline countdown display |
| `jellyfish-background/` | Animated background effect |

### Shared Utilities

```
src/app/shared/
├── ag-grid/                  # AG Grid configuration
│   └── ag-grid-setup.ts
├── components/               # Shared components
│   └── terminal-confirm-modal/
├── formatters/               # Date/number formatters
│   └── ngb-date-br-parser-formatter.ts  # Brazilian date format (dd/mm/yyyy)
├── storage/                  # Storage abstraction
│   ├── storage-service.ts
│   └── session-storage-service.ts
├── stores/                   # Reusable store factories
│   └── paginated-search-store.ts
├── themes/                   # Theme configurations
│   └── ag-grid-theme.ts
└── validators/               # Custom validators
    ├── cnpj.validator.ts           # CNPJ validation
    └── cnpj-unique.validator.ts    # Async CNPJ uniqueness
```

### Mock API System

All API endpoints have corresponding mock data in `src/app/api/mock-data/`:

```
mock-data/
├── classificacoes-anbima.mock.ts
├── fundo-cnpj.mock.ts
├── fundo-wizard.mock.ts
├── indexadores.mock.ts
├── instituicoes.mock.ts
├── users.mock.ts
└── index.ts
```

**Production Safety:**
Mock files are replaced during production builds via `fileReplacements` in project.json:
- `mock-tokens.ts` → `mock-tokens.production.ts`
- `mock-users.ts` → `mock-users.production.ts`
- `mock-data/index.ts` → `mock-data.production.ts`
- `mock-notification-hub.service.ts` → `mock-notification-hub.service.production.ts`

### Environment Configuration

Environment files in `src/environments/`:

| Environment | Auth | SignalR | Use Case |
|-------------|------|---------|----------|
| `environment.local-noauth.ts` | Mock | Mock | Default dev (`npm start`) |
| `environment.local-auth.ts` | Auth0 | Mock | Auth testing (`npm run start:auth`) |
| `environment.development.ts` | Configurable | Configurable | CI/CD |
| `environment.production.ts` | Auth0 | Real | Production |

Additional environment settings:
- `signalr.useMock`: Enable/disable mock SignalR
- `toast.delay`: Toast notification duration
- `pagination.defaultPageSize`: Default items per page
- `features.sidenavDefaultCollapsed`: Sidenav initial state

## Technology Stack

### Core Framework
- **Angular 21.0** with TypeScript 5.9
- **Standalone Components**: No NgModules
- **@angular/build**: Application builder with Vite
- **RxJS 7.8**: Reactive programming

### UI & Styling
- **Bootstrap 5.3.8**: UI framework
- **@ng-bootstrap/ng-bootstrap 20.0**: Angular Bootstrap components
- **Bootstrap Icons 1.13.1**: Icon library
- **SCSS**: Stylesheets
- **AG Grid 34.3**: Data grids

### State Management & Data
- **@ngrx/signals 21.0**: Signal-based state management
- **angular-auth-oidc-client 21.0**: Auth0 OIDC authentication
- **@microsoft/signalr 10.0**: Real-time communications
- **Dexie 4.2**: IndexedDB wrapper (offline support)
- **ngx-echarts 21.0 / echarts 6.0**: Charts

### Development Tools
- **Vitest 4.0.8**: Unit testing
- **@vitest/coverage-v8**: Code coverage
- **knip 5.78**: Unused code detection
- **IBM Plex fonts**: Typography

## Code Standards

### Angular Patterns

**DO:**
- Use standalone components (default in Angular 21)
- Use signals: `signal()`, `computed()`, `toSignal()`
- Use `inject()` function instead of constructor injection
- Use `input()` and `output()` instead of decorators
- Set `changeDetection: ChangeDetectionStrategy.OnPush`
- Use native control flow: `@if`, `@for`, `@switch`
- Use Reactive Forms

**DON'T:**
- Use `@HostBinding` or `@HostListener` (use `host` object)
- Use `mutate` on signals (use `update` or `set`)
- Write arrow functions in templates

### Brazilian-Specific Utilities

The app includes utilities for Brazilian data formats:

```typescript
// CNPJ Validation
import { cnpjValidator } from './shared/validators/cnpj.validator';

// CNPJ Mask Directive
<input appCnpjMask formControlName="cnpj">

// Brazilian Date Formatter (dd/mm/yyyy)
import { NgbDateBrParserFormatter } from './shared/formatters/ngb-date-br-parser-formatter';

// Currency Mask
<input appCurrencyMask formControlName="valor">
```

### File Organization

```
src/app/
├── api/                      # API client and mock data
├── auth/                     # Authentication (OIDC, guards, mock auth)
├── config/                   # Configuration (API URL, etc.)
├── directives/               # Shared directives
├── features/                 # Feature modules (lazy-loaded)
│   ├── admin/
│   ├── cadastro/             # Main feature area
│   │   ├── calendario/
│   │   ├── fundos/wizard/
│   │   └── indexadores/
│   ├── cadastros/
│   ├── dashboard/
│   ├── login/
│   └── profile/
├── layout/                   # Layout components
├── models/                   # TypeScript interfaces
├── services/                 # Global singleton services
├── shared/                   # Shared utilities
├── testing/                  # Test utilities
├── app.ts                    # Root component
├── app.routes.ts             # Top-level routes
└── app.config.ts             # App configuration
```

### Naming Conventions

- **Components**: PascalCase class, kebab-case files (`fund-list.ts` → `FundList`)
- **Services**: PascalCase with suffix (`toast-service.ts` → `ToastService`)
- **Directives**: kebab-case with suffix (`only-numbers.directive.ts`)
- **Models**: kebab-case with suffix (`calendario.model.ts`)
- **Routes**: kebab-case with suffix (`cadastro.routes.ts` → `CADASTRO_ROUTES`)

## Build Configuration

### Bundle Size Budgets
- Initial bundle: 500kB warning, 1MB error
- Component styles: 4kB warning, 8kB error

### Development Server
- Proxies `/api/**` to `http://localhost:5071`
- Proxies `/hubs/**` to `http://localhost:5071`

## Testing

Tests use **Vitest 4.0.8** with `.spec.ts` extension, co-located with source files.

```bash
nx test core-ledger-ui           # Run all tests
nx test core-ledger-ui --watch   # Watch mode
```

**Testing Utilities:**
- `InMemoryStorageService`: Mock storage implementation
- `test-helpers.ts`: Shared test utilities
- `fake-indexeddb`: IndexedDB mocking for Dexie tests
