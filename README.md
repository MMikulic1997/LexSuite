# LexSuite

Sustav za upravljanje pravnim predmetima za odvjetničke urede.

## Preduvjeti

- [Go](https://go.dev/) 1.26+ (backend)
- [Node.js](https://nodejs.org/) v18+ i [pnpm](https://pnpm.io/) (frontend)
- PostgreSQL 14+

## Pokretanje (development)

```bash
pnpm install
export DATABASE_URL="postgres://user:pass@localhost:5432/lexsuite?sslmode=disable"
pnpm dev
```

Ovo pokreće frontend i backend paralelno:
- Frontend: `http://localhost:3000` (Vite, proxy `/api` → 3001)
- Backend API: `http://localhost:3001` (`cd backend && go run ./cmd/server`)

Shema baze se automatski kreira/ažurira pri pokretanju backenda.

## Struktura projekta

```
LexSuite/
├── frontend/              React aplikacija (Vite + Mantine)
├── shared/                Zajednički TypeScript tipovi (API ugovor)
├── backend/               Go API + PostgreSQL
│   ├── cmd/server/        HTTP server (servira i frontend build)
│   ├── cmd/sqlite2pg/     Alat za migraciju stare SQLite baze u PostgreSQL dump
│   └── internal/
│       ├── api/           Handleri (rute i JSON oblici isti kao u starom Express backendu)
│       └── db/schema.sql  PostgreSQL shema
├── backend-legacy/        Stari Node/Express + SQLite backend (samo za referencu)
└── Dockerfile             Build za produkciju (frontend + Go)
```

## Env varijable (backend)

| Varijabla | Opis | Default |
|-----------|------|---------|
| `DATABASE_URL` | PostgreSQL connection string (obavezno) | – |
| `PORT` | Port | `3001` |
| `JWT_SECRET` | Tajni ključ za JWT. **Postaviti u produkciji!** Ako nije postavljen koristi se stari ugrađeni ključ (postojeći tokeni ostaju valjani). | stari ključ |
| `UPLOADS_DIR` | Direktorij za uploadane dokumente | `../uploads` (Docker: `/app/data/uploads`) |
| `FRONTEND_BUILD` | Direktorij s buildom frontenda | `../frontend/dist` (Docker: `/app/public`) |

## Struktura predmeta

Oznaka se automatski generira:
- **KP** = Kazneni predmet → `KP0001/25`
- **UP** = Upravni predmet → `UP0001/25`
- **PP** = Parični predmet → `PP0001/25`
- **OS** = Obiteljski predmet → `OS0001/25`

## Migracija podataka iz SQLite u PostgreSQL

`sqlite2pg` čita staru `lexsuite.db` i generira SQL dump (shema + podaci, jedna transakcija):

```bash
cd backend
go run ./cmd/sqlite2pg -o lexsuite.sql /putanja/do/lexsuite.db
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f lexsuite.sql   # u PRAZNU bazu
```

- Ako uz `.db` postoje `-wal`/`-shm` datoteke, kopiraj ih zajedno (ili zaustavi stari server prije kopiranja).
- `-data-only` izostavlja `CREATE TABLE` (ako je shemu već kreirao server).
- Lozinke (bcrypt) ostaju iste; korisnici se prijavljuju kao i prije.
- Putanje dokumenata se pretvaraju u relativne (`<predmetId>/<datoteka>`) – same datoteke kopiraj u `UPLOADS_DIR`.
- Binarni `sqlite2pg` je uključen i u Docker image (`/app/sqlite2pg`).

## Deploy (Railway)

Railway builda `Dockerfile` (vidi `railway.json`). Potrebno:
- PostgreSQL servis → `DATABASE_URL` na backend servisu
- `JWT_SECRET`
- Volume montiran na `/app/data` (za uploadane dokumente u `/app/data/uploads`)
