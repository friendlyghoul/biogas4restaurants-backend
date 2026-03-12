# 🌿 Biogas4Restaurants — Backend API

Node.js + Express + PostgreSQL (Prisma) backend hosted on Railway.

**Frontend repo:** `biogas4restaurants-frontend`
**Live API:** `https://biogas4restaurants-api.up.railway.app`

---

## What it does

- Receives IoT sensor data from Raspberry Pi at pilot sites
- Stores readings in PostgreSQL (temperature, pressure, pH, gas flow)
- Serves a public dashboard API consumed by the frontend
- Tracks daily summaries, LPG savings, and feedstock logs

---

## Setup

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/biogas4restaurants-backend.git
cd biogas4restaurants-backend

# 2. Install
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL and IOT_API_KEY

# 4. Run database migrations
npm run db:generate
npm run db:migrate

# 5. Start dev server
npm run dev
```

---

## API Endpoints

### Public (no auth required)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/health` | Health check |
| GET | `/api/dashboard/sites` | List all active pilot sites |
| GET | `/api/dashboard/live/:siteId` | Latest IoT reading |
| GET | `/api/dashboard/history/:siteId?days=30` | Daily summaries |
| GET | `/api/dashboard/stats/:siteId` | Cumulative pilot stats |

### IoT (requires `Authorization: Bearer <IOT_API_KEY>`)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/iot/reading` | Submit sensor reading from Pi |
| POST | `/api/iot/daily` | Submit daily feedstock log |

### Site Management
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/sites` | List sites |
| POST | `/api/sites` | Create pilot site |

---

## Railway Deployment

1. Create a new Railway project
2. Add a **PostgreSQL** plugin — `DATABASE_URL` is auto-injected
3. Connect this GitHub repo
4. Add environment variables from `.env.example`
5. Railway auto-deploys on every push to `main`

---

## Raspberry Pi Integration

On your Pi, send readings every 5 minutes with:

```bash
curl -X POST https://biogas4restaurants-api.up.railway.app/api/iot/reading \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_IOT_API_KEY" \
  -d '{
    "siteId": "YOUR_SITE_ID",
    "temperatureC": 34.5,
    "gasPressureKpa": 2.1,
    "phLevel": 7.1,
    "gasFlowM3h": 0.18,
    "ambientTempC": 28.0
  }'
```

---

## License

CC0 1.0 Universal — Public Domain.
