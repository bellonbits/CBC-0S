# CBC-OS

**Competency-Based Curriculum Operating System** — a school management platform built for Kenya's CBC framework.

## Features

- School registration and admin onboarding
- Teacher account management with auto-generated credentials
- Competency tracking across grades 4–6
- Student progress and assessment recording
- Offline-capable via SQLite (localStorage fallback in browser, Capacitor SQLite on mobile)
- Real-time data sync with Supabase

## Tech Stack

- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS v4 + Framer Motion
- **Backend:** Supabase (PostgreSQL, Auth, Storage, RLS)
- **Mobile:** Capacitor (Android / iOS)

## Getting Started

```bash
npm install
cp .env.example .env   # add your Supabase keys
npm run dev
```

## Environment Variables

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_SUPABASE_SERVICE_ROLE_KEY=
```

## Database Migrations

Run `migrations/001_add_teacher_management.sql` in the Supabase SQL Editor to set up teacher management, RLS policies, and the `email`/`status`/`avatar_url` profile columns.

## Deployment

Deployed on Vercel: [cbc-os.vercel.app](https://cbc-os.vercel.app)

---

© 2025 Peter Gatitu
