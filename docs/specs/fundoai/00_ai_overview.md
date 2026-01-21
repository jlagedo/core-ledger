# Assistente de Melhores Práticas - Implementation Overview

## Summary

This document outlines the incremental implementation plan for the Best Practices Assistant feature. The implementation is broken into small, testable slices that build upon each other.

**Key Strategy**: Prioritize **Pure Model Integration** (Claude's trained knowledge) before implementing RAG and document storage. This allows for an early demo with a fully functional AI assistant using Claude's fund administration expertise.

## Implementation Slices

| Slice | Name | Description | Dependencies |
|-------|------|-------------|--------------|
| **Phase 1: Frontend UI** |
| 01 | Tips Panel Skeleton | Basic sidebar component structure | None |
| 02 | Tips Panel States | Loading, empty, error state handling | 01 |
| 03 | Static Tips Service | Angular service with hardcoded tips | 01, 02 |
| 04 | Wizard Integration | Connect panel to wizard navigation | 01, 02, 03 |
| 05 | Tip Card Component | Individual tip card with markdown | 01, 02 |
| 06 | Feedback UI | Feedback buttons (frontend only) | 05 |
| **Phase 2: Backend Foundation** |
| 07 | Backend Models | .NET DTOs and domain models | None |
| 08 | Backend Controller | API endpoints (static data) | 07 |
| 09 | API Client Integration | Connect Angular to backend | 03, 08 |
| **Phase 3: Pure Model Integration** |
| 10 | LLM Service | Claude API integration with structured output | None |
| 11 | Pure Model Service | PureModelAssistenteService (no RAG) | 08, 10 |
| 12 | Contextual Tips | Send form context to Claude | 09, 11 |
| **Phase 4: Knowledge Base (Deferred)** |
| 13 | Document Schema | Database schema for knowledge base | None |
| 14 | Document Upload API | Backend endpoint for uploads | 07, 13 |
| 15 | Document Admin UI | Basic admin interface | 14 |
| **Phase 5: RAG Pipeline (Deferred)** |
| 16 | Embedding Service | Service to generate embeddings | 13 |
| 17 | Vector Storage | pgvector setup and repository | 13, 16 |
| 18 | Vector Search | Vector search implementation | 17 |
| 19 | RAG Orchestration | Complete RAG pipeline | 11, 18 |
| **Phase 6: Advanced Features (Deferred)** |
| 20 | Caching Layer | Redis caching | 11 or 19 |
| 21 | Feedback Persistence | Save feedback to database | 06, 08 |

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│  PHASE 1: MVP (Slices 01-06)                                        │
│  Frontend-only with static tips                                     │
├─────────────────────────────────────────────────────────────────────┤
│  PHASE 2: Backend Foundation (Slices 07-09)                         │
│  API integration with static backend tips                           │
├─────────────────────────────────────────────────────────────────────┤
│  PHASE 3: Pure Model Integration (Slices 10-12)         ⚡ DEMO     │
│  Claude integration with form context (no RAG)                      │
├─────────────────────────────────────────────────────────────────────┤
│  PHASE 4: Knowledge Base (Slices 13-15)                 ⏸️  DEFERRED │
│  Document storage and admin interface                               │
├─────────────────────────────────────────────────────────────────────┤
│  PHASE 5: RAG Pipeline (Slices 16-19)                   ⏸️  DEFERRED │
│  Embeddings, vector search, RAG orchestration                       │
├─────────────────────────────────────────────────────────────────────┤
│  PHASE 6: Advanced Features (Slices 20-21)              ⏸️  DEFERRED │
│  Caching, feedback persistence                                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Pure Model vs RAG Strategy

### Phase 3: Pure Model (Demo-Ready)

The Pure Model approach uses Claude's trained knowledge directly:

```
┌─────────────┐     ┌─────────────────────────────┐     ┌─────────────┐
│   Angular   │────▶│  PureModelAssistenteService │────▶│   Claude    │
│   Frontend  │     │  (form context → prompt)    │     │     API     │
└─────────────┘     └─────────────────────────────┘     └─────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────────┐
                    │  StaticAssistenteService    │
                    │  (fallback on LLM failure)  │
                    └─────────────────────────────┘
```

**Benefits:**
- Fast implementation (3 slices)
- No infrastructure (no pgvector, no embeddings)
- Claude already knows fund administration concepts
- Easy to demo and iterate

**Limitations:**
- No domain-specific documents (CVM 175, ANBIMA codes)
- May hallucinate specific regulatory details
- No audit trail of sources

### Phase 5: RAG (Future Enhancement)

When domain accuracy becomes critical:

```
┌─────────────┐     ┌─────────────────────────────┐     ┌─────────────┐
│   Angular   │────▶│    RagAssistenteService     │────▶│   Claude    │
│   Frontend  │     │  (vector search + context)  │     │     API     │
└─────────────┘     └─────────────────────────────┘     └─────────────┘
                                 │
                    ┌────────────┴────────────┐
                    ▼                         ▼
          ┌─────────────────┐       ┌─────────────────┐
          │  Vector Search  │       │    Documents    │
          │    (pgvector)   │       │   (PostgreSQL)  │
          └─────────────────┘       └─────────────────┘
```

**When to upgrade to RAG:**
- Regulatory accuracy is critical
- Need to cite specific document sources
- Compliance requires audit trail
- Hallucinations become problematic

## Feature Flags

```json
{
  "Features": {
    "Assistente": {
      "Enabled": true,
      "UsePureModel": true,
      "UseRAG": false,
      "UseRedisCache": false,
      "SendFormContext": true
    }
  }
}
```

## Validation Strategy

Each slice includes:
- **Acceptance Criteria**: Clear conditions for completion
- **Test Plan**: How to validate the implementation
- **Manual Testing**: Steps to verify functionality

## File Naming Convention

All slice specifications follow the pattern:
```
docs/specs/fundoai/XX_ai_<feature_name>.md
```

Where XX is a two-digit number (01-21) indicating the implementation order.

## Demo Milestone

After completing **Phase 3 (Slice 12)**, the system will have:

- ✅ Full UI for tips display and feedback
- ✅ Backend API with service abstraction
- ✅ Claude integration for intelligent tips
- ✅ Form context awareness (step + field values)
- ✅ Graceful fallback to static tips
- ✅ Ready for stakeholder demo

This provides a fully functional AI assistant without the complexity of document management, embeddings, or vector search.
