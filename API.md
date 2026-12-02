# BYV AGRI AI — API

## SDK Access
All data access via the pre-initialized Base44 client:
```js
import { base44 } from '@/api/base44Client';
base44.entities.<Entity>.list(sort?, limit?)
base44.entities.<Entity>.filter(query, sort?, limit?)
base44.entities.<Entity>.get(id)
base44.entities.<Entity>.create(data)
base44.entities.<Entity>.update(id, data)
base44.entities.<Entity>.delete(id)
```

## Auth SDK
```js
base44.auth.me()
base44.auth.isAuthenticated()
base44.auth.logout(redirectUrl?)
base44.auth.redirectToLogin(nextUrl?)
base44.auth.updateMe(data)
base44.users.inviteUser(email, role)
```

## Integrations Available
- `InvokeLLM` — LLM generation (for future AI Assistant)
- `UploadPrivateFile` / `UploadPublicFile` — file storage
- `SendEmail` — notifications
- `GenerateImage` / `GenerateVideo` / `GenerateSpeech`

## Custom Backend Functions
None yet. Future: AI Gateway, Knowledge retrieval, Weather proxy, Payment provider integration.

## Conventions
- APIs validate tenant ownership via RLS automatically.
- No endpoint allows arbitrary record access by ID change — RLS filters per user.