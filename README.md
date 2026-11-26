# izaiahtech-wordseeker-admin

Word Seeker admin for activities, questions, options, and publish status.

Supabase is not connected yet. Content stays in this browser. Sign-in uses one admin email and password from `.env.local`. There is no signup.

## Develop

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `AUTH_SECRET` in `.env.local`.
