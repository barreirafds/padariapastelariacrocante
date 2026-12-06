# Database backup and recovery

Pastelaria Crocante stores all business data in PostgreSQL. Treat backups as mandatory before go-live.

## What to back up

- Full database (schema + data): users, customers, products, orders, order items, payments, production items, settings, audit logs, marketing consents, price history.
- Application secrets are **not** in the database — keep env vars / secret manager entries separately.

## Neon

1. Enable **point-in-time recovery** / automatic backups in the Neon console.
2. For manual export:

```bash
pg_dump "$DATABASE_URL" --format=custom --file=pastelaria-$(date -u +%Y%m%dT%H%M%SZ).dump
```

3. Restore:

```bash
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" pastelaria-YYYYMMDDTHHMMSSZ.dump
```

## Self-hosted PostgreSQL

### Daily logical backup (cron example)

```bash
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DIR=/var/backups/pastelaria
mkdir -p "$DIR"
pg_dump -Fc -h "$PGHOST" -U "$PGUSER" -d pastelaria_crocante -f "$DIR/pastelaria-$STAMP.dump"
find "$DIR" -type f -mtime +30 -delete
```

Store dumps off-box (S3, Backblaze, encrypted volume). Encrypt at rest.

### Recovery drill

1. Provision an empty database.
2. Restore the latest dump.
3. Point a staging backend at the restored DB.
4. Verify order counts, latest payments and admin login.
5. Document RTO/RPO for the bakery.

## Application-level notes

- Flyway migrations must be applied after restore if restoring an older dump onto a newer app version (or restore schema version matching the dump).
- Do not mix test databases with production dumps.
- After a disaster restore, rotate admin passwords if compromise is suspected.
- Audit logs are retained in the database dump; export them separately if required for compliance archives.

## Verification checklist after restore

- [ ] `SELECT count(*) FROM products;` returns 40 (unless catalogue changed).
- [ ] Latest order reference and payment totals match pre-incident notes.
- [ ] Admin can log in; employees can create an order.
- [ ] Settings (NIF, phones, slogan) look correct; address still empty if never set.
