# Deployment

## Overview

| Component | Recommended host |
|---|---|
| Frontend SPA | Vercel |
| Backend API | Railway or Render |
| PostgreSQL | Neon |
| Source & CI | GitHub + GitHub Actions |

## Environment variables

### Backend (Railway / Render)

| Variable | Required | Description |
|---|---|---|
| `SPRING_DATASOURCE_URL` | Yes | JDBC URL, e.g. `jdbc:postgresql://…/neondb?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` | Yes | Database user |
| `SPRING_DATASOURCE_PASSWORD` | Yes | Database password |
| `ADMIN_USERNAME` | Yes (first boot) | Bootstrap admin username |
| `ADMIN_PASSWORD` | Yes (first boot) | Bootstrap admin password (strong, unique) |
| `ADMIN_NAME` | Yes (first boot) | Display name |
| `ADMIN_EMAIL` | Yes (first boot) | Admin email |
| `CORS_ALLOWED_ORIGINS` | Yes | Frontend origin(s), comma-separated |
| `LOGIN_MAX_ATTEMPTS` | No | Default `5` |
| `LOGIN_WINDOW_MINUTES` | No | Default `15` |
| `SERVER_SERVLET_SESSION_COOKIE_SECURE` | Prod | Set `true` behind HTTPS |

For Neon you can set `DATABASE_URL` to the Neon connection string directly
(`postgresql://…?sslmode=require`). The backend converts it to JDBC automatically.
See [NEON.md](NEON.md) for the full Neon setup guide.

Alternatively set explicit JDBC variables:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://ep-xxxxx.region.aws.neon.tech/neondb?sslmode=require
SPRING_DATASOURCE_USERNAME=…
SPRING_DATASOURCE_PASSWORD=…
```

### Frontend (Vercel)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Yes in prod | Absolute API base, e.g. `https://api.example.com/api` |

Build command: `npm run build`  
Output directory: `dist`  
Root: `frontend`

Configure the SPA to talk to the API over HTTPS. Session cookies require:

- Same-site compatible cookie settings (`SameSite=None; Secure` for cross-site hosts)
- CORS with `allowCredentials` and exact frontend origin
- Prefer placing API and SPA under a shared parent domain when possible

## Backend build

```bash
cd backend
mvn -DskipTests package
java -jar target/pastelaria-crocante-1.0.0.jar
```

Flyway runs automatically on startup.

## Frontend build

```bash
cd frontend
npm ci
npm run build
```

## Production checklist

1. Strong admin password via env (no defaults in production).
2. HTTPS only; secure cookies enabled.
3. CORS limited to the real frontend origin.
4. Database backups scheduled (see [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md)).
5. Smoke-test login, create order, payment, production list and print.
6. Confirm PWA installs without caching `/api` responses.

## What is not claimed complete

External Neon / Vercel / Railway projects are **not** provisioned by this repository alone.  
Supply credentials in the host dashboards and verify each environment after first deploy.
