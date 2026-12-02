# BYV AGRI AI — ARCHITECTURE

## Stack
- **Frontend:** React 18 + Vite + Tailwind CSS + shadcn/ui
- **Backend:** Base44 platform (entities, auth, integrations, hosting)
- **Data:** Base44 entities (document store with RLS)
- **Auth:** Platform-managed (tokens, sessions, OTP, OAuth)

## Module Map
```
src/
  App.jsx                  # Router: auth routes + protected AppLayout
  index.css                # Dark command-center design tokens
  components/
    AppLayout.jsx          # Command shell: desktop rail + top bar + mobile bottom nav
    ProtectedRoute.jsx     # Auth gate
    dashboard/             # Bento dashboard sections (StatCard, HeroStage, ...)
  lib/
    navigation.js          # Centralized nav config (desktop rail + mobile bar)
    AuthContext.jsx        # Auth state
  pages/
    Home.jsx               # Operational dashboard (live data)
    MyFarm.jsx             # Farm CRUD
    ModulePlaceholder.jsx  # Honest "pending" stub for upcoming modules
    Login/Register/ForgotPassword/ResetPassword
base44/
  entities/                # Organization, Farm, Field, Crop, Livestock, Task
```

## Design System
- Dark slate console (`#0F172A` backdrop, `#1E293B` cards, `#334155` hairlines)
- Emerald primary `#10B981`, amber warning `#F59E0B`, rose critical `#EF4444`
- Display: Plus Jakarta Sans · Body: Inter
- Tabular numerals for metrics, pill badges for AI risk levels

## Multi-Tenant Strategy
- **Current:** owner-based isolation via RLS (`created_by_id` + admin).
- **Target:** Organization membership entity + `user.data.tenant_id`; records scoped by `data.tenant_id`.

## Extensibility
- New modules: add entity → add page → register route in `App.jsx` → add nav item in `navigation.js`.
- Species/farm types are enum-driven; additional values need no architecture change.