---
description: Review implementation against a specification slice
allowed-tools: Read, Glob, Grep, mcp__angular-cli__get_best_practices, mcp__angular-cli__list_projects
argument-hint: [spec path or pattern, e.g., "fundoai/01" or "fundoai/tips_panel"]
---

# Review Implementation Against Specification

You are reviewing an implementation against its specification slice.

## Target Specification

The user wants to review: **$ARGUMENTS**

## Step 1: Find the Specification File

Search for specification documents matching the argument:

1. **If path includes folder** (e.g., "fundoai/01"):
   - Search in `docs/specs/{folder}/` for files matching the pattern
   - Numeric pattern: `XX_*.md` where XX matches the number
   - Text pattern: `*{text}*.md` case-insensitive

2. **If just a number or text** (e.g., "01" or "tips_panel"):
   - Search across all `docs/specs/*/` directories
   - List matching files and ask user to confirm if multiple matches

Use: `find docs/specs -name "*.md" | grep -i "$ARGUMENTS" | head -10`

## Step 2: Read the Specification

Read the matched specification and extract:
1. **Component/Feature name** from Objective or Technical Details
2. **File locations** from Component Location section
3. **Technical implementation** details (types, interfaces, methods)
4. **Acceptance Criteria** checklist
5. **Test Plan** requirements
6. **Dependencies** on other slices

## Step 3: Determine Technology Stack

Based on the specification, identify:

| Stack | Indicators |
|-------|------------|
| **Angular** | Component, service, `.ts/.html/.scss` files, `apps/core-ledger-ui/` |
| **.NET** | Controller, DTO, domain models, `libs/core-ledger-dotnet/` |
| **Both** | API integration specs that span frontend and backend |

## Step 4: Find Implementation

### 4a. Angular Components/Services
Search in `apps/core-ledger-ui/src/`:
- Use component/service name from spec as search term
- Read `.ts`, `.html`, and `.scss` files
- Check for related types/interfaces

### 4b. .NET Controllers/Services
Search in `libs/core-ledger-dotnet/`:
- Check `CoreLedger.Api/Controllers/` for controllers
- Check `CoreLedger.Application/` for services/handlers
- Check `CoreLedger.Domain/` for domain models

### 4c. Cross-Cutting Search
Before marking ANY requirement as missing, search the broader directory:
```
Grep patterns by requirement type:
- Validation: validator|Validator|validate
- State management: signal|computed|effect|store
- Error handling: error|Error|catch|throw
- API calls: HttpClient|fetch|subscribe
```

## Step 5: Get Best Practices (Angular Only)

For Angular implementations, verify against current standards:
1. Call `mcp__angular-cli__list_projects` to get workspace info
2. Call `mcp__angular-cli__get_best_practices` with workspacePath
3. Check implementation against these best practices

## Step 6: Generate Checklist Report

Compare implementation against spec. Output format:

### Specification Overview
- **Spec File**: `[path to spec]`
- **Objective**: [spec objective]
- **Dependencies**: [list dependencies and their status]

### Technical Implementation
| Element | Spec | Status | Location |
|---------|------|--------|----------|
| [Component/Class] | [expected] | ✅/❌ | [file:line] |
| [Method/Property] | [expected] | ✅/❌ | [file:line] |
| ... | ... | ... | ... |

### Acceptance Criteria
| # | Criteria | Status | Notes |
|---|----------|--------|-------|
| 1 | [criteria from spec] | ✅/❌ | [implementation details] |
| 2 | [criteria from spec] | ✅/❌ | [implementation details] |
| ... | ... | ... | ... |

### Test Coverage
| Test Type | Spec Requirement | Status | Location |
|-----------|------------------|--------|----------|
| Unit | [test case] | ✅/❌ | [file:line] |
| Manual | [manual test] | N/A | [notes] |
| ... | ... | ... | ... |

### Best Practices (Angular)
- Standalone component: ✅/❌
- OnPush change detection: ✅/❌
- inject() function: ✅/❌
- Modern control flow (@if, @for): ✅/❌
- Signals usage: ✅/❌
- input()/output() over decorators: ✅/❌

### Summary
- **Acceptance Criteria**: X/Y completed (Z%)
- **Tests**: X/Y implemented
- **Missing Items**: [list critical missing items]
- **Recommendations**: [list improvement suggestions]
