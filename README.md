# Pastelaria Crocante — Order Management System

Secure, production-oriented order management for **Pastelaria Crocante** (Portuguese bakery & pastry).  
UI language: **European Portuguese (PT-PT)**. Source code and technical docs: **English**.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, Lucide, Recharts, React Router, PWA |
| Backend | Java 21, Spring Boot 3.3, Spring Security, Spring Data JPA, Flyway, Bean Validation |
| Database | PostgreSQL (Neon compatible) |
| Deploy targets | Vercel (frontend), Railway/Render (backend), GitHub Actions CI |

## Features

- Session authentication with CSRF, BCrypt passwords, role-based access (`ADMINISTRATOR` / `EMPLOYEE`)
- Catalogue of 40 seeded products (weight, unit and Sonhos hybrid pricing)
- Orders with concurrency-safe references (`ENC-YYYY-000001`), deposits, payments and refunds
- Automatic overdue detection (Europe/Lisbon, configurable minutes)
- Daily production aggregation and preparation tracking
- Dashboard KPIs and charts from live data
- Customers, marketing consent and GDPR anonymisation
- Receipt printing (58 mm / 80 mm / A4) and reports (CSV / print-PDF)
- Configurable business settings (address left empty until provided)

## Project layout

```
frontend/     React SPA (Vite)
backend/      Spring Boot API
docs/         Operations and security notes
.github/      CI workflows
.env.example  Environment variable template
```

## Prerequisites

- Java 21+
- Maven 3.9+
- Node.js 20+
- PostgreSQL 14+ (local or Neon)

## Quick start (local)

### 1. Database

**Neon (recommended):** create a project at [console.neon.tech](https://console.neon.tech) and copy the connection string. Full guide: [docs/NEON.md](docs/NEON.md).

**Local PostgreSQL:**

```bash
createdb pastelaria_crocante
```

### 2. Environment

Copy `.env.example` and set at least:

```bash
# Neon (preferred): paste the Neon URI as-is
export DATABASE_URL='postgresql://USER:PASSWORD@ep-xxxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require'

# Or local JDBC:
# export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/pastelaria_crocante
# export SPRING_DATASOURCE_USERNAME=pastelaria
# export SPRING_DATASOURCE_PASSWORD=your-password

export ADMIN_USERNAME=admin
export ADMIN_PASSWORD='choose-a-strong-password'
export ADMIN_NAME='Administrador'
export ADMIN_EMAIL=admin@pastelariacrocante.pt
export CORS_ALLOWED_ORIGINS=http://localhost:5173
```

The first boot runs Flyway migrations and creates the administrator from these variables. **Never commit real passwords.**

### 3. Backend

```bash
cd backend
mvn spring-boot:run
# API: http://localhost:8080
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
# App: http://localhost:5173 (proxies /api → :8080)
```

### 5. Tests

```bash
cd backend && mvn test
cd frontend && npm run build
```

## Business rules (summary)

- **Sonhos**: 1–4 units → €1.30/un.; 5+ → €20.00/kg (weight required; never both tariffs).
- **Deposit**: total **>** €50 → 50% required (threshold and percentage configurable).
- **Overdue**: pickup datetime + overdue minutes (default 30) in `Europe/Lisbon`, without replacing operational status.
- **Money**: `BigDecimal` / `NUMERIC`, half-up to 2 decimal places; order lines store price snapshots.

## Company defaults

| Field | Value |
|---|---|
| Name | Pastelaria Crocante |
| NIF | 507184122 |
| Telephone | 214 445 900 |
| Mobile / WhatsApp | 960 097 264 |
| Slogan | A diferença da Qualidade |
| Currency | EUR |
| Timezone | Europe/Lisbon |
| Address | Configurable (not invented) |

## Documentation

- [Deployment](docs/DEPLOYMENT.md)
- [Database backup & recovery](docs/BACKUP_AND_RECOVERY.md)
- [Security notes](docs/SECURITY.md)

## Licence

Proprietary — Pastelaria Crocante. All rights reserved.
