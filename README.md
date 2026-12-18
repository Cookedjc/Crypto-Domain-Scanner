This is a hosted App on Replit that uses OpenSSL to discover cryptographic elements on any external domain and port
<img width="4032" height="497" alt="Mermaid-preview" src="https://github.com/user-attachments/assets/2ec8972c-9295-403a-be1e-a7e7e1b3e55a" />

## Run with Docker

Docker Compose runs the app and PostgreSQL as separate containers. Docker Engine
and the Docker Compose plugin must be installed.

1. Copy `.env.example` to `.env`.
2. Generate two secrets and use them to replace the example values in `.env`:

   ```sh
   openssl rand -hex 24
   openssl rand -hex 32
   ```

   Use the first value for `POSTGRES_PASSWORD` and the second for
   `SESSION_SECRET`. Keep `.env` private and do not commit it.
3. Build and start the containers:

   ```sh
   docker compose up --build -d
   ```
4. Open `http://localhost:5000` (or the port set by `APP_PORT`).

The app applies the database schema at startup. Back up an existing database
before upgrading; schema changes can require manual review. PostgreSQL data is stored in the
`postgres_data` named volume and survives container recreation. Stop the stack
with `docker compose down`. **To permanently delete the database and all stored
app data**, run `docker compose down -v`.

### First login and access

This creates a **new, empty database**; it does not copy data from Replit.
For a fresh install, create an administrator from the Docker host:

```sh
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
INSERT INTO users (email, display_name, user_type)
VALUES ('admin@example.com', 'Administrator', 'admin')
ON CONFLICT (email) DO NOTHING;
SQL
```

The app's existing authentication intentionally allows administrator login
without a password. **Do not expose this installation to the public internet
without an access-control layer or changes to authentication.** The Compose
file binds the web port to the Docker host's loopback interface only.

OpenSSL is included for scans. Custom scripts requiring additional commands
(including Azure CLI for Azure Key Vault operations) need those tools added to
the image. Files uploaded to `/tmp` are temporary and are not persisted by the
database volume. Configured script output directories are container paths;
mount a host directory if you need those outputs to survive recreation.

## Recent Code Changes

### Hardened Policy Matching & Compliance Reporting (December 2026)

- **OID-first policy matching (`server/policy-matcher.ts`)**: Added a dedicated policy evaluation module with a built-in OID registry covering symmetric, hash, MAC/KDF, classical asymmetric, and NIST post-quantum algorithms (ML-KEM, ML-DSA, SLH-DSA). Components are resolved by OID first with normalized algorithm-name fallback (`oid`, `oid-fallback`, `name`).
- **Real key-size extraction & metadata completeness checks**: Extracts key sizes from CycloneDX metadata, parameter sets/curves, OIDs, or algorithm names before falling back to NIST level estimates. Flags components missing `cryptoProperties` or with an `Unknown` primitive so incomplete assets do not silently pass compliance.
- **Three-state compliance API (`server/routes.ts`, `shared/routes.ts`)**: Updated `POST /api/policies/match` and `GET /api/reports/dashboard` to return `compliant`, `needs_review`, and `violation` statuses, review warnings, resolution metadata (`matchMethod`, `oid`, `resolvedAlgorithm`, `resolvedPrimitive`, `resolvedKeySize`, `keySizeSource`), summary counters, and `complianceStatus=needs_review` filtering.
- **Policies UI enhancements (`client/src/pages/policies.tsx`)**: Upgraded the CBOM Matching tab with a four-card summary (Total Matches with OID vs. Name breakdown, Compliant, Needs Review, Violations), status filter controls, a Resolution column, and combined violation/warning findings.
- **Reports UI enhancements (`client/src/pages/reports.tsx`, `client/src/hooks/use-reports.ts`)**: Added `Needs Review` to the compliance filter bar and Overview pie chart, expanded the Compliance tab with four KPI cards and a Match Resolution Breakdown bar, added resolution metadata and warnings to the Compliance Details table and search, and included the new metrics in text snapshot exports.

