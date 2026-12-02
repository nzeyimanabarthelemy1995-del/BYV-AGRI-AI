# BYV AGRI AI — AI ARCHITECTURE

## Status
**Foundation only.** No live AI provider is connected. The dashboard shows an AI Recommendation feed that is explicitly labelled as illustrative — no fake AI claims.

## Planned Architecture
```
AI Gateway
   ↓
Intent Detection
   ↓
Authorization (RLS-aware — AI only sees user-permitted data)
   ↓
Context Retrieval (farm/crop/livestock/finance)
   ↓
Knowledge Retrieval (approved knowledge base)
   ↓
AI Model (InvokeLLM — provider-agnostic)
   ↓
Safety / Guardrails
   ↓
Response (classified: confidence, source, risk level, action type)
   ↓
Audit
```

## AI Safety Rules (binding)
- AI must NOT present itself as a veterinarian.
- Health outputs classified: INFORMATION · POSSIBLE CONDITION · RISK INDICATOR · RECOMMENDED NEXT STEP · PROFESSIONAL REVIEW REQUIRED · EMERGENCY.
- No unsupported definitive diagnoses. No invented dosages. No dangerous autonomous actions.
- High-risk actions require human review.
- Risk levels: LOW · MEDIUM · HIGH · CRITICAL (pill badges in UI).

## Provider Abstraction
Conceptual interface to allow future provider changes:
```
AIProvider
├── generateText()
├── analyzeImage()
├── embed()
├── retrieve()
└── moderate()
```
Implemented via `base44.integrations.Core.InvokeLLM` (model param allows provider switching).

## Planned Agents
Crop · Livestock · Veterinary Support · Poultry · Feed · Farm Business · Finance · Weather · Market · Learning · Processing · Operations. Start with a safe decision-support assistant; no premature autonomous agents.