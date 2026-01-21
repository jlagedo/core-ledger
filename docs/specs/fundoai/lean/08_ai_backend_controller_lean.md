# Slice 08: Backend Controller - Lean Spec

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| **Localização do Controller** | `apps/core-ledger-api/Controllers/AssistenteController.cs` |
| **Localização da Interface** | `libs/core-ledger-dotnet/CoreLedger.Application/Assistente/Interfaces/IAssistenteService.cs` |
| **Localização do Service** | `libs/core-ledger-dotnet/CoreLedger.Application/Assistente/Services/StaticAssistenteService.cs` |
| **Namespace Controller** | `CoreLedger.Api.Controllers` |
| **Namespace Application** | `CoreLedger.Application.Assistente.*` |
| **Base Route** | `/api/v1/assistente` |
| **Autenticação** | `[Authorize]` obrigatório |
| **Fase MVP** | Dados estáticos (sem IA/LLM) |

## 2. Modelo de Dados

### IAssistenteService Interface

```csharp
public interface IAssistenteService
{
    Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default);
    Task<DicasResponse> ObterDicasPorEtapaAsync(int etapaId, string? tipoFundo = null, string? publicoAlvo = null, CancellationToken ct = default);
    Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default);
}
```

### Estrutura de Dados Estáticos

O serviço mantém um `Dictionary<int, List<DicaDto>>` com dicas pré-cadastradas por etapa do wizard.

Chaves da estrutura:
- `1` - Identificação
- `2` - Classificação
- `5` - Taxas
- (demais etapas conforme expansão)

## 3. Regras de Negócio

### Endpoints

| Método | Rota | Request | Response | Validação |
|--------|------|---------|----------|-----------|
| `POST` | `/api/v1/assistente/dicas` | `DicasRequest` (body) | `DicasResponse` (200) | `etapa` entre 1 e 8 |
| `GET` | `/api/v1/assistente/dicas/etapa/{etapaId}` | `etapaId` (path), `tipoFundo`, `publicoAlvo` (query) | `DicasResponse` (200) | `etapaId` entre 1 e 8 |
| `POST` | `/api/v1/assistente/feedback` | `FeedbackRequest` (body) | 204 No Content | `dicaId` não vazio |

### Validações de Entrada

| Campo | Regra | Resposta de Erro |
|-------|-------|------------------|
| `request.Etapa` (POST dicas) | Deve estar entre 1 e 8 | 400 "Etapa deve estar entre 1 e 8" |
| `etapaId` (GET dicas/etapa) | Deve estar entre 1 e 8 | 400 "Etapa deve estar entre 1 e 8" |
| `request.DicaId` (POST feedback) | Não pode ser vazio ou nulo | 400 "DicaId é obrigatório" |

### Lógica do Serviço

| Método | Comportamento MVP |
|--------|-------------------|
| `ObterDicasAsync` | Busca dicas da etapa → Filtra por `campoAtivo` se fornecido → Ordena por relevância decrescente |
| `ObterDicasPorEtapaAsync` | Busca dicas da etapa → Ordena por relevância decrescente → Ignora filtros de `tipoFundo`/`publicoAlvo` (MVP) |
| `RegistrarFeedbackAsync` | Apenas loga feedback no `ILogger` → Retorna sem persistir |

### Dicas Estáticas de Exemplo

**Etapa 1 (Identificação):**
| ID | Tipo | Título | Relevância | Campos Relacionados |
|----|------|--------|------------|---------------------|
| `id-001` | `informacao` | Nome do Fundo | 0.9 | `nome`, `nomeFantasia` |
| `id-002` | `sugestao` | CNPJ | 0.85 | `cnpj` |

**Etapa 5 (Taxas):**
| ID | Tipo | Título | Relevância | Campos Relacionados |
|----|------|--------|------------|---------------------|
| `tx-001` | `referencia` | Taxa de Administração | 0.95 | `taxaAdministracao` |
| `tx-002` | `sugestao` | High Water Mark | 0.88 | `highWaterMark`, `taxaPerformance` |
| `tx-003` | `alerta` | Taxa de Performance | 0.82 | `taxaPerformance` |

## 4. Estrutura da Arquitetura

```
┌─────────────────────────────────────┐
│   AssistenteController              │
│   /api/v1/assistente                │
│   - POST /dicas                     │
│   - GET /dicas/etapa/{id}           │
│   - POST /feedback                  │
└─────────────┬───────────────────────┘
              │ injects
              ▼
┌─────────────────────────────────────┐
│   IAssistenteService                │
│   (interface)                       │
└─────────────┬───────────────────────┘
              │ implements
              ▼
┌─────────────────────────────────────┐
│   StaticAssistenteService           │
│   - Dictionary<int, List<DicaDto>>  │
│   - Filtragem por campo             │
│   - Ordenação por relevância        │
│   - Log de feedback                 │
└─────────────────────────────────────┘
```

## 5. Dependency Injection

Registrar no `Program.cs`:
```csharp
services.AddScoped<IAssistenteService, StaticAssistenteService>();
```

## 6. Testes Requeridos

### Unit Tests - StaticAssistenteService

**Cenários de Sucesso:**
- `ObterDicasAsync` com `Etapa = 5` retorna dicas de taxas
- `ObterDicasAsync` com `CampoAtivo = "taxaPerformance"` filtra apenas dicas relacionadas ao campo
- `ObterDicasPorEtapaAsync` retorna dicas ordenadas por relevância
- `RegistrarFeedbackAsync` completa sem exceção

**Cenários de Borda:**
- `ObterDicasPorEtapaAsync` com etapa desconhecida (ex: 99) retorna lista vazia
- `ObterDicasAsync` com `CampoAtivo` inexistente retorna lista vazia

### Unit Tests - AssistenteController

**Validações:**
- `ObterDicas` com `Etapa = 0` retorna `400 Bad Request`
- `ObterDicasPorEtapa` com `etapaId = 10` retorna `400 Bad Request`
- `RegistrarFeedback` com `DicaId` vazio retorna `400 Bad Request`

**Sucesso:**
- `ObterDicasPorEtapa` com `etapaId = 5` retorna `200 OK` com `DicasResponse`
- `RegistrarFeedback` válido retorna `204 No Content`

### Integration Tests

**API Tests:**
- `GET /api/v1/assistente/dicas/etapa/5` retorna 200 e JSON válido
- `POST /api/v1/assistente/dicas` com payload válido retorna 200
- `POST /api/v1/assistente/feedback` retorna 204
- Endpoints exigem token de autorização (401 sem token)

### Manual Testing

Comandos curl para validação:
```bash
# Get tips for step 5
curl -X GET "http://localhost:5071/api/v1/assistente/dicas/etapa/5" \
  -H "Authorization: Bearer {token}"

# Get contextual tips
curl -X POST "http://localhost:5071/api/v1/assistente/dicas" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{"etapa": 5, "campoAtivo": "taxaAdministracao"}'

# Submit feedback
curl -X POST "http://localhost:5071/api/v1/assistente/feedback" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{"dicaId": "tx-001", "util": true}'
```

## 7. Referências

| Componente | Referência |
|------------|------------|
| **DTOs** | Slice 07: Backend Models |
| **Padrões de Controller** | Outros controllers em `apps/core-ledger-api/Controllers/` |
| **Clean Architecture** | `libs/core-ledger-dotnet/CoreLedger.Application/` |
| **DI Configuration** | `apps/core-ledger-api/Program.cs` |

## 8. Checklist de Validação

- [ ] Interface `IAssistenteService` criada com os 3 métodos especificados
- [ ] `StaticAssistenteService` implementa `IAssistenteService`
- [ ] Serviço contém dicas estáticas para pelo menos etapas 1, 2 e 5
- [ ] `AssistenteController` criado com `[Authorize]` e rota base correta
- [ ] Endpoint `POST /dicas` valida range de etapa (1-8)
- [ ] Endpoint `GET /dicas/etapa/{id}` valida range de etapaId (1-8)
- [ ] Endpoint `POST /feedback` valida presença de `dicaId`
- [ ] Filtro por `campoAtivo` funciona corretamente em `ObterDicasAsync`
- [ ] Dicas são ordenadas por relevância decrescente
- [ ] Feedback é apenas logado (sem persistência na fase MVP)
- [ ] Serviço registrado no DI container como `Scoped`
- [ ] OpenAPI/Swagger gera documentação automaticamente
- [ ] Unit tests do serviço cobrem cenários de sucesso e borda
- [ ] Unit tests do controller cobrem validações de input
- [ ] Integration tests validam autenticação e contratos HTTP
- [ ] Manual testing com curl confirma endpoints funcionais
