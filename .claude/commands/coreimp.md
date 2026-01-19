---
description: Implement a specification slice with step-by-step guidance
allowed-tools: Read, Glob, Grep, Write, Edit, Bash, mcp__angular-cli__get_best_practices, mcp__angular-cli__list_projects, mcp__angular-cli__find_examples, mcp__angular-cli__search_documentation
argument-hint: [spec path or pattern, e.g., "fundoai/01" or "fundoai/tips_panel"]
---

# Implement Specification Slice

You are implementing a feature based on its specification slice.

## Target Specification

The user wants to implement: **$ARGUMENTS**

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

## Step 2: Read and Analyze the Specification

Read the matched specification and create a detailed implementation plan:

### 2a. Extract Key Information
- **Objective**: What this slice achieves
- **Scope**: Boundaries of implementation
- **Technical Details**: Code structure, types, methods
- **File Locations**: Where files should be created
- **Dependencies**: Other slices that must be completed first
- **Acceptance Criteria**: Definition of done

### 2b. Check Dependencies
For each dependency listed:
1. Search for existing implementation
2. If not found, warn user before proceeding
3. Dependencies are BLOCKING - do not proceed without them

## Step 3: Get Best Practices

### For Angular implementations:
1. Call `mcp__angular-cli__list_projects` to get workspace info
2. Call `mcp__angular-cli__get_best_practices` with workspacePath
3. Call `mcp__angular-cli__find_examples` for relevant patterns

### For .NET implementations:
- Follow Clean Architecture patterns
- Use CQRS with MediatR for commands/queries
- Follow repository patterns from existing code

## Step 4: Pre-Implementation Checklist

Before writing code, verify:

- [ ] All dependencies are implemented
- [ ] Understand the file structure from spec
- [ ] Have read similar existing implementations
- [ ] Best practices guidelines are loaded
- [ ] Target directories exist

## Step 5: Create Implementation Plan

Present a structured plan to the user:

### Implementation Plan for: [Slice Name]

**Objective**: [objective from spec]

**Files to Create/Modify**:
| File | Action | Purpose |
|------|--------|---------|
| [path] | Create/Modify | [description] |
| ... | ... | ... |

**Implementation Order**:
1. [First task] - [brief description]
2. [Second task] - [brief description]
3. ...

**Acceptance Criteria Summary**:
- [ ] [criteria 1]
- [ ] [criteria 2]
- ...

**Shall I proceed with implementation?**

## Step 6: Implement

Follow the spec precisely. For each file:

### 6a. Angular Components
```
- Create standalone component
- Use OnPush change detection
- Use inject() for dependencies
- Use input()/output() for component API
- Use signals for state
- Use @if/@for/@switch control flow
- Follow SCSS patterns from design system
```

### 6b. .NET Code
```
- Create DTOs in Application layer
- Create domain models in Domain layer
- Create handlers with MediatR
- Create controllers with proper routing
- Add validation with FluentValidation
```

### 6c. Tests
```
- Create unit tests matching spec's Test Plan
- Follow existing test patterns in codebase
- Include all test cases from spec
```

## Step 7: Post-Implementation Verification

After implementation, run verification:

### 7a. Build Check
```bash
nx build core-ledger-ui  # For Angular
dotnet build             # For .NET
```

### 7b. Test Check
```bash
nx test core-ledger-ui   # For Angular
dotnet test              # For .NET
```

### 7c. Acceptance Criteria Validation
Go through each acceptance criterion and verify:
- [ ] [criteria] → Implemented in [file:line]

## Step 8: Summary Report

After implementation, provide:

### Implementation Summary

**Slice**: [name]
**Status**: ✅ Complete / ⚠️ Partial / ❌ Failed

**Files Created/Modified**:
| File | Status |
|------|--------|
| [path] | ✅ Created |
| ... | ... |

**Acceptance Criteria**:
| # | Criteria | Status |
|---|----------|--------|
| 1 | [criteria] | ✅/❌ |
| ... | ... | ... |

**Tests**:
| Test | Status |
|------|--------|
| [test name] | ✅/❌ |
| ... | ... |

**Build Status**: ✅ Pass / ❌ Fail
**Test Status**: ✅ Pass / ❌ Fail

**Notes**:
- [Any important notes or deviations from spec]

**Next Steps**:
- [Suggested next slice to implement based on dependencies]
