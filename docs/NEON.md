# Ligar a Neon (PostgreSQL)

A aplicação Spring Boot usa PostgreSQL. A Neon fornece PostgreSQL gerido na cloud.

## 1. Criar o projeto na Neon

1. Abra [https://console.neon.tech](https://console.neon.tech) e inicie sessão.
2. Crie um projeto (região europeia recomendada, por exemplo **Frankfurt** / `eu-central-1`).
3. Crie uma base de dados (pode manter `neondb` ou criar `pastelaria_crocante`).
4. Em **Connection details**, copie a connection string no formato:

```text
postgresql://USER:PASSWORD@ep-xxxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

Não partilhe esta string em chats, issues ou commits.

## 2. Configurar o backend

Pode usar **uma** das opções:

### Opção A — `DATABASE_URL` (recomendada com Neon)

```bash
export DATABASE_URL='postgresql://USER:PASSWORD@ep-xxxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require'
export ADMIN_USERNAME=admin
export ADMIN_PASSWORD='palavra-passe-forte'
export ADMIN_NAME='Administrador'
export ADMIN_EMAIL=admin@pastelariacrocante.pt
```

O backend converte automaticamente a URL Neon para JDBC.

### Opção B — variáveis Spring explícitas

```bash
export SPRING_DATASOURCE_URL='jdbc:postgresql://ep-xxxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require'
export SPRING_DATASOURCE_USERNAME='USER'
export SPRING_DATASOURCE_PASSWORD='PASSWORD'
```

`SPRING_DATASOURCE_URL` tem prioridade sobre `DATABASE_URL`.

## 3. Arrancar e migrar

```bash
cd backend
mvn spring-boot:run
```

No primeiro arranque, o Flyway cria o esquema, carrega os 40 produtos e (se as variáveis `ADMIN_*` estiverem definidas) cria o administrador.

## 4. Produção (Railway / Render)

No painel do serviço do backend, defina:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | Connection string da Neon |
| `ADMIN_USERNAME` | Utilizador admin |
| `ADMIN_PASSWORD` | Palavra-passe forte |
| `ADMIN_NAME` | Nome apresentado |
| `ADMIN_EMAIL` | E-mail admin |
| `CORS_ALLOWED_ORIGINS` | URL do frontend (Vercel) |

## 5. Verificação rápida

```bash
# Depois do arranque
curl -s -c /tmp/neon-cookies -b /tmp/neon-cookies https://SEU-BACKEND/api/auth/csrf
# Inicie sessão e confirme GET /api/products → 40 produtos
```

## Notas

- A Neon exige SSL (`sslmode=require`).
- Não faça commit de `.env` com credenciais reais.
- Para cópias de segurança, veja [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md).
