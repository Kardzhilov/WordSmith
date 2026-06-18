# WordSmith Agent Map

Visual guide to when and how to use each specialist agent.

---

## Which agent should I start with?

```mermaid
flowchart TD
    YOU(["🧑 You have a task"])
    YOU --> Q1{"What kind of work?"}

    Q1 -->|"Ambiguous / multi-step"| SC[Swarm Coordinator]
    Q1 -->|"Feature, bug, refactor"| PL[Planner]
    Q1 -->|"Quick investigation"| RA[Research Analyst]
    Q1 -->|"Dependabot PR merged"| DV[Dependabot Verifier]
    Q1 -->|"Docs might need updating"| DM[Documentation Maintainer]
    Q1 -->|"Performance complaint"| PO[Performance Optimizer]
    Q1 -->|"Security concern"| SR[Security Reviewer]

    style SC fill:#4A90D9,color:#fff
    style PL fill:#7B68EE,color:#fff
    style RA fill:#20B2AA,color:#fff
    style DV fill:#CD853F,color:#fff
    style DM fill:#3CB371,color:#fff
    style PO fill:#FF8C00,color:#fff
    style SR fill:#DC143C,color:#fff
```

---

## Full handoff map

Every arrow is an explicit handoff defined in the agent's frontmatter. Dashed borders = read-only agents. Solid borders = agents that can edit files.

```mermaid
flowchart TB
    %% ── Orchestrator ──────────────────────────────
    SC(["🎯 Swarm Coordinator\n<i>Routes all work types</i>"]):::readonly

    %% ── Planning & Research ───────────────────────
    PL(["📋 Planner\n<i>Creates implementation-ready plans</i>"]):::readonly
    RA(["🔍 Research Analyst\n<i>Root-cause & codebase investigation</i>"]):::readonly
    AR(["🏗️ Architect\n<i>Boundaries, contracts, design review</i>"]):::readonly

    %% ── Implementation ───────────────────────────
    IM(["⚙️ Implementer\n<i>TDD code changes</i>"]):::editor

    %% ── Review & Validation ──────────────────────
    CR(["👁️ Code Reviewer\n<i>Quality, maintainability, TDD evidence</i>"]):::readonly
    TE(["🧪 Test Engineer\n<i>Vitest/Supertest, coverage, TDD checks</i>"]):::editor
    PE(["🎭 Playwright E2E\n<i>Browser flows, a11y, screenshots</i>"]):::editor

    %% ── Specialist Review ────────────────────────
    SR(["🔒 Security Reviewer\n<i>Auth, cookies, secrets, supply chain</i>"]):::readonly
    PO(["⚡ Performance Optimizer\n<i>Measure → plan → hand off</i>"]):::readonly
    DV(["📦 Dependabot Verifier\n<i>Dependency risk & gate runner</i>"]):::readonly
    DM(["📝 Documentation Maintainer\n<i>Docs impact & updates</i>"]):::editor

    %% ── Coordinator routes to first-stop agents ──
    SC -->|"Plan Work"| PL
    SC -->|"Investigate"| RA
    SC -->|"Verify Dependabot"| DV
    SC -->|"Check Documentation"| DM
    SC -.->|"routes by type"| AR
    SC -.->|"routes by type"| SR
    SC -.->|"routes by type"| IM
    SC -.->|"routes by type"| PO

    %% ── Planner handoffs ─────────────────────────
    PL -->|"Research Unknowns"| RA
    PL -->|"Review Architecture"| AR
    PL -->|"Begin Implementation"| IM

    %% ── Research Analyst handoffs ────────────────
    RA -->|"Update Plan"| PL
    RA -->|"Architecture Review"| AR
    RA -->|"Implement Fix"| IM

    %% ── Architect handoffs ───────────────────────
    AR -->|"Request Research"| RA
    AR -->|"Revise Plan"| PL
    AR -->|"Security Review"| SR

    %% ── Implementer handoffs ─────────────────────
    IM -->|"Clarify Plan"| PL
    IM -->|"Request Research"| RA
    IM -->|"Submit Code Review"| CR

    %% ── Code Reviewer handoffs ───────────────────
    CR -->|"Request Fixes"| IM
    CR -->|"Send To Tests"| TE
    CR -->|"Security Review"| SR

    %% ── Test Engineer handoffs ───────────────────
    TE -->|"Request Test Fixes"| IM
    TE -->|"Run E2E"| PE
    TE -->|"Docs Impact"| DM

    %% ── Playwright E2E handoffs ──────────────────
    PE -->|"Request UI Fixes"| IM
    PE -->|"Docs Impact"| DM

    %% ── Security Reviewer handoffs ───────────────
    SR -->|"Request Remediation"| IM
    SR -->|"Revise Plan"| PL
    SR -->|"Architecture Concern"| AR

    %% ── Performance Optimizer handoffs ────────────
    PO -->|"Plan Optimization"| PL
    PO -->|"Implement Optimization"| IM
    PO -->|"Review Architecture"| AR

    %% ── Dependabot Verifier handoffs ─────────────
    DV -->|"Fix Dependency Failure"| IM
    DV -->|"Security Review"| SR
    DV -->|"Docs Impact"| DM

    %% ── Documentation Maintainer handoffs ────────
    DM -->|"Request Clarification"| PL
    DM -->|"Review Docs Change"| CR

    %% ── Styles ───────────────────────────────────
    classDef readonly stroke-dasharray:5 5,stroke:#888,fill:#f9f9f9,color:#333
    classDef editor stroke:#333,fill:#e8f4e8,color:#333
```

---

## Typical workflow sequences

### Feature / Bug (the default pipeline)

```mermaid
sequenceDiagram
    actor User
    participant SC as Swarm Coordinator
    participant PL as Planner
    participant AR as Architect
    participant IM as Implementer
    participant CR as Code Reviewer
    participant TE as Test Engineer
    participant PE as Playwright E2E
    participant DM as Documentation Maintainer

    User->>SC: Describe the task
    SC->>PL: Plan Work
    PL->>AR: Review Architecture (if cross-package)
    AR-->>PL: Findings / approval
    PL->>IM: Begin Implementation
    Note over IM: TDD: red → green → refactor
    IM->>CR: Submit Code Review
    CR->>TE: Send To Tests
    TE->>PE: Run E2E (if UI)
    PE-->>IM: Request UI Fixes (if needed)
    TE->>DM: Docs Impact
    DM-->>CR: Review Docs Change
```

### Security-sensitive change

```mermaid
sequenceDiagram
    actor User
    participant SC as Swarm Coordinator
    participant SR as Security Reviewer
    participant AR as Architect
    participant PL as Planner
    participant IM as Implementer

    User->>SC: Auth / cookie / validation change
    SC->>SR: Security Review
    SR->>AR: Architecture Concern (if design-level)
    AR-->>PL: Revise Plan
    SR->>IM: Request Remediation (if code fix needed)
    IM->>SR: Re-review after fix
```

### Dependabot merge

```mermaid
sequenceDiagram
    actor User
    participant SC as Swarm Coordinator
    participant DV as Dependabot Verifier
    participant SR as Security Reviewer
    participant IM as Implementer
    participant DM as Documentation Maintainer

    User->>SC: Dependabot PR merged
    SC->>DV: Verify Dependabot
    DV->>SR: Security Review (if risky)
    DV->>IM: Fix Dependency Failure (if gates fail)
    DV->>DM: Docs Impact (if setup changed)
```

### Performance investigation

```mermaid
sequenceDiagram
    actor User
    participant PO as Performance Optimizer
    participant AR as Architect
    participant PL as Planner
    participant IM as Implementer

    User->>PO: Report slowness with evidence
    PO->>AR: Review Architecture (if structural)
    PO->>PL: Plan Optimization
    PL->>IM: Begin Implementation
```

---

## Quick-reference table

| Agent | Role | Read-only? | Start here when… |
|-------|------|:----------:|-------------------|
| **Swarm Coordinator** | Routes work to specialists | ✅ | You're unsure which agent to pick, or the task spans multiple concerns |
| **Planner** | Scopes & sequences work | ✅ | You need a plan before coding — features, bugs, refactors |
| **Research Analyst** | Investigates unknowns | ✅ | Root cause is unclear, or you need codebase/external research |
| **Architect** | Guards system shape | ✅ | Cross-package changes, API contracts, Prisma schema, design review |
| **Implementer** | Writes code (TDD) | ❌ | You have an approved plan and need code changes |
| **Code Reviewer** | Reviews implementation | ✅ | Implementation is done and needs quality/TDD-evidence review |
| **Test Engineer** | Runs & writes tests | ❌ | Post-review validation, coverage gaps, test strategy |
| **Playwright E2E** | Browser-level validation | ❌ | UI flows, accessibility, visual checks, e2e test authoring |
| **Security Reviewer** | Security audit | ✅ | Auth, cookies, tokens, secrets, validation, dependency risk |
| **Performance Optimizer** | Perf investigation | ✅ | Measured slowness with baseline evidence |
| **Dependabot Verifier** | Dependency gate runner | ✅ | A Dependabot PR was merged or a dependency was updated |
| **Documentation Maintainer** | Docs impact & edits | ❌ | Code/API/setup/behavior changed and docs may need updating |
