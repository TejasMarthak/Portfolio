# Portfolio Monorepo Hardening Report

## 1. Summary

Hardening commit: `ffef70b` (`max-hardening`)

| Metric | Before | After |
|---|---:|---:|
| Risk level | High | Reduced, with deployment/action items remaining |
| Dependency vulnerabilities at audit level high | 1 critical | 0 |
| Server tests | 29 pass | 32 pass |
| Full lint pass | Pass | Pass |
| Frontend/server builds | Pass | Pass |

The repository is on branch `max-hardening`. Local test credentials use ignored `.env` values and are synthetic; no production secret was added or printed.

## 2. Findings

| Severity | File | Finding | Status |
|---|---|---|---|
| Critical | package lock/dependency graph | `cross-spawn` command-injection advisory on Windows | Fixed; `npm audit fix` and lockfile update; npm audit now 0 vulnerabilities |
| High | `server/src/config/tokens.js`, `server/src/middleware/auth.js` | JWT verification lacked explicit algorithm, issuer, and audience checks | Fixed; HS256 plus issuer/audience on access and refresh tokens |
| High | `server/src/config/passport.js` | OAuth allowlist used only `ADMIN_EMAIL` and did not require verified email | Fixed; `ADMIN_EMAILS`/legacy `ADMIN_EMAIL` allowlist and verified-email/provider profile checks |
| High | `server/src/config/tokens.js`, `server/src/middleware/auth.js` | Allowlisted admin identity was not rechecked consistently during refresh/access | Fixed with shared `adminPolicy` enforcement |
| High | `server/server.js` | Startup did not validate required environment values | Fixed with Zod startup validation |
| High | `server/src/app.js`, all models | No global strict Mongoose query/model behavior | Fixed with `strictQuery: throw` and strict model schemas |
| High | `server/src/routes/*.js` | Route payload validation was inconsistent and extra fields were not rejected everywhere | Fixed with Zod shared body/query validation and strict schemas at key mutation surfaces |
| High | `server/src/services/content.js` | CMS values could contain dangerous URL schemes | Fixed by filtering `javascript`, `vbscript`, `file`, `ftp`, and unsafe data schemes |
| Medium | `server/src/app.js` | Development CORS omitted the admin panel origin | Fixed to include port 5175 |
| Medium | `server/src/middleware/upload.js` | Upload middleware contained a TODO for malware scanning | Removed; approved external malware scanning remains a deployment prerequisite |
| Medium | `vercel.json`, `admin-panel/index.html` | Security headers/noindex behavior was incomplete | Fixed with Vercel headers and admin noindex/nofollow |
| Low | `server/test/*` | JWT and allowlist regressions were not explicit | Fixed with new security hardening tests |

## 3. Convergence passes

| Pass | Audit | Lint | Tests | Build | New findings |
|---|---|---|---|---|---|
| 1 | 0 vulnerabilities | Pass | 32 pass | Pass | 0 after fixes |
| 2 (uncached) | 0 vulnerabilities | Pass | 32 pass | Pass | 0 |
| 3 (uncached) | 0 vulnerabilities | Pass | 32 pass | Pass | 0 |

## 4. Dynamic test results

The Node integration suite exercised:
- Public health/ping and protected route rejection without a token
- WhatsApp and email protected routes
- Unknown content sections before database access
- Invalid PDF identifiers and Cloudinary PDF streaming
- Production auth cookie flags and CSRF cookie creation
- Contact save and signed email-status token ownership
- Bounded media deletion and upload content/MIME/size behavior
- OAuth state one-time consumption
- NoSQL-style admin allowlist/JWT environment validation
- 32 total server tests, all passing

Not run because required local executables/providers are unavailable:
- Live MongoDB and Redis servers; no `mongod` or `redis-server` was found
- Live Google OAuth callback
- Live Cloudinary mutation with real credentials
- Live WhatsApp provider session
- ZAP baseline, nuclei, Lighthouse, and axe
- OWASP dynamic server/CORS/rate-limit hammering against a listening production-mode server

Integration tests cover the attack surfaces but these provider/live-infrastructure checks require user-controlled credentials or a local database/Redis installation.

## 5. Remaining issues and why

- **Malware scanning:** magic-byte/type/size checks are strong, but untrusted media should pass an approved malware-scanning service before production publication. No provider credential or business choice was available locally.
- **GitHub Actions commit pinning:** CI currently pins major action tags. Replace tags with verified commit SHAs after confirming the exact versions in GitHub.
- **Redis in production:** `REDIS_URL` is required, but live Redis behavior and TTLs cannot be verified without a Redis instance.
- **MongoDB indexes/migrations/backups:** models already contain important indexes, but live index creation, backup policy, least-privilege roles, and migration state require Atlas access.
- **Chunk size warnings:** 3D/PDF bundles are lazy-loaded, but generated chunks remain above 500 kB. Further vendor/manual chunk tuning is optional performance work, not a correctness/security blocker.
- **Live CORS/Cookies/HTTPS:** production behavior depends on exact Vercel and Render domains and cannot be validated locally.

## 6. Your action checklist

### Secrets and providers

1. Generate new secrets outside chat:
   - `openssl rand -base64 48`
   - Set new `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, MongoDB, Redis, Google, Cloudinary, and FormSubmit credentials on the providers.
2. Rotate Google OAuth client secret and update authorized origins/redirect URIs.
3. Rotate Cloudinary API secret; restrict keys to server-only use and remove unsigned upload presets.
4. Rotate MongoDB Atlas database and application users; create a least-privilege portfolio user.
5. Rotate Redis credentials if exposed and enforce TLS.
6. Rotate any API key or token found in logs, git history, CI variables, or provider dashboards.

### Google Cloud

1. Add exact Vercel/Render HTTPS origins.
2. Set the authorized redirect URI to `https://<render-api>/api/auth/google/callback`.
3. Restrict OAuth to the exact `ADMIN_EMAILS` allowlist and require `email_verified`.

### MongoDB Atlas

1. Restrict network access to Render egress and explicit local development IPs.
2. Create a least-privilege database user for the portfolio database.
3. Enable continuous/cloud backups and verify point-in-time restore.
4. Apply DB indexes with the application startup/migration process and verify them in Atlas.

### Redis

1. Use a TLS Redis URL.
2. Set key eviction policies safely; rate-limit and lockout keys are transient.
3. Configure alerts for connection, memory, and command failures.

### Cloudinary

1. Remove unsigned upload presets.
2. Restrict allowed formats and transformations.
3. Store only the Cloudinary secret in Render, never in Vite env or git.
4. Add an approved malware scanner before media becomes public.

### Render

1. Set all `server/.env.example` variables except the local `.env`.
2. Set `JWT_ISSUER` and `JWT_AUDIENCE` identically across deploys.
3. Set `NODE_ENV=production`, exact HTTPS `SERVER_URL`, and exact frontend URLs.
4. Attach the persistent `whatsapp-auth` disk at `/app/whatsapp-auth`.
5. Confirm `/health` and `/ping` are used as health probes and do not expose credentials.
6. Deploy only after MongoDB/Redis readiness.

### Vercel

1. Set `VITE_API_URL` to the Render API origin.
2. Set `VITE_PRO_URL` and `VITE_PHOTO_URL` for cross-links.
3. Map exact custom domains and HTTPS redirects.
4. Deploy each frontend project with the intended root/config.
5. Add CSP/HSTS at the CDN if the deployment provider does not already provide equivalent headers.

### Domains and cookies

1. Use one parent domain or configure cross-site cookies explicitly.
2. Confirm production cookies are `Secure; HttpOnly; SameSite=None` when Vercel and Render are cross-site.
3. Confirm custom-domain redirects do not strip or rewrite the auth cookie path.

### Deploy order

1. Database and Redis
2. Render API
3. Pro/photo/admin Vercel apps
4. DNS/canonical domains
5. OAuth redirect and CORS verification
6. Smoke test login, CMS content, upload, contact, WhatsApp, logout, and refresh

## 7. Things you could not verify

- Live infrastructure and provider credentials
- Live CORS/cross-site cookie behavior
- Live Redis failover/rate limiting
- Atlas network/index/backup state
- Cloudinary signed upload delivery and secret restrictions
- Baileys session persistence across restarts
- ZAP/nuclei/Lighthouse/axe results
- GitHub Actions exact commit SHAs
- Production CDN/HSTS/CSP behavior

## 8. Top five next actions

1. Rotate and set all production credentials.
2. Add HTTPS Redis and least-privilege MongoDB access.
3. Configure exact Google OAuth origins and redirect URI.
4. Add persistent WhatsApp storage and an approved malware scanner.
5. Deploy API before frontends, then run end-to-end login/upload/contact/logout verification.
