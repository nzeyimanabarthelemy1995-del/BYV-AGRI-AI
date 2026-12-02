# BYV AGRI AI — AI ARCHITECTURE

## Status
**Foundation only.** No live AI provider is connected. The dashboard AI Recommendation feed is explicitly labelled illustrative. No autonomous diagnosis, prescriptions, dosages, or treatment recommendations exist (per the No Fake AI rule). The Health module is observation → record → professional review only.

## Planned Architecture
```
AI Gateway → Intent Detection → Authorization (RLS-aware) → Context Retrieval
→ Knowledge Retrieval → AI Model (InvokeLLM, provider-agnostic) → Safety/Guardrails
→ Classified Response (confidence, source, risk level, action) → Audit
```

## AI Safety Rules (binding)
- AI must NOT present itself as a veterinarian.
- Health outputs classified: INFORMATION · POSSIBLE CONDITION · RISK INDICATOR · RECOMMENDED NEXT STEP · PROFESSIONAL REVIEW REQUIRED · EMERGENCY.
- No unsupported definitive diagnoses. No invented dosages. No dangerous autonomous actions.
- High-risk actions require human review.

## Provider Abstraction
`AIProvider { generateText, analyzeImage, embed, retrieve, moderate }` via `base44.integrations.Core.InvokeLLM` (model param enables provider switching).

## Prepared (not implemented)
Crop · Livestock · Veterinary Support · Poultry · Feed · Farm Business · Finance · Weather · Market · Learning · Processing · Operations agents. Start with a safe decision-support assistant; no premature autonomous agents.