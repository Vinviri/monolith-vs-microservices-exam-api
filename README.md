# Monolith vs Microservices: Online Exam REST API

Source code and load test results from my undergraduate thesis (Informatics, Universitas Gunadarma, 2026). The thesis compares the performance of a **monolithic** and a **microservices** architecture for the REST API of an online exam system. Both versions are built with Node.js, Express, and PostgreSQL, run with Docker Compose, and were load-tested with Apache JMeter at 200, 500, and 1,000 concurrent users.

## Research goal

Measure how the same online exam workflow (log in, fetch questions, submit answers, read the score) performs under increasing load when it is built as:

- one Express application with one database (monolithic), and
- an API gateway in front of four independent services, each with its own database (microservices).

The metrics compared are average response time, throughput, and error rate, with CPU and memory usage recorded alongside.

## Architecture

### Monolithic

```mermaid
flowchart LR
    client["Client / JMeter"] -->|"HTTP :3000"| app["Monolithic app<br/>Express"]
    app --> db[("PostgreSQL<br/>ujian_online")]
```

### Microservices

```mermaid
flowchart LR
    client["Client / JMeter"] -->|"HTTP :3000"| gw["API Gateway<br/>http-proxy-middleware"]
    gw -->|"/api/auth"| auth["auth-service :3001"]
    gw -->|"/api/soal"| soal["soal-service :3002"]
    gw -->|"/api/ujian"| ujian["ujian-service :3003"]
    gw -->|"/api/penilaian"| nilai["penilaian-service :3004"]
    auth --> authdb[("auth_db")]
    soal --> soaldb[("soal_db")]
    ujian --> ujiandb[("ujian_db")]
    nilai --> nilaidb[("penilaian_db")]
```

Service names are in Indonesian: **soal** = questions, **ujian** = exam, **penilaian** = grading. Each service owns its database, so there are no foreign keys across services.

## Tech stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (Docker image `node:22-alpine`) |
| Web framework | Express 5 |
| Database | PostgreSQL 15, accessed with `pg` (node-postgres) |
| API gateway | `http-proxy-middleware` |
| Containers | Docker, Docker Compose |
| Load testing | Apache JMeter 5.6.3 |
| Local process runner | `concurrently` (microservices without Docker) |

## Repository structure

```
.
├── monolithic/          Express app, setup script, Dockerfile, docker-compose.yml
├── microservices/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── soal-service/
│   ├── ujian-service/
│   ├── penilaian-service/
│   └── docker-compose.yml
└── results/
    ├── jmeter/          JMeter summary CSVs per architecture and the .jmx test plans
    ├── resource-usage/  CPU and memory samples recorded during the tests
    └── charts/          Charts used in the thesis
```

## Getting started

### Prerequisites

- Docker with Docker Compose v2 (for example Docker Desktop)
- Without Docker: Node.js 20.6 or newer and a PostgreSQL server

Run **one architecture at a time**. Both publish the API on port 3000.

### Monolithic

```bash
cd monolithic
cp .env.example .env      # then replace the placeholder values
docker compose up --build
```

### Microservices

```bash
cd microservices
cp .env.example .env      # then replace the placeholder values
docker compose up --build
```

The API is available at `http://localhost:3000`. On every start, each service first runs its `setup.js`, which creates the tables if they do not exist and inserts a demo user and two sample questions only when the tables are empty. Stop with `docker compose down`, or `docker compose down -v` to also delete the database data.

### Without Docker

This is how the services were run during the original measurements (Node.js on the host, PostgreSQL in Docker).

```bash
# Monolithic: start PostgreSQL on localhost:5433 first (for example: docker compose up db)
cd monolithic
npm install
node setup.js
node server.js

# Microservices: start the four databases on localhost:5434-5437 first
#   (for example: docker compose up auth_db soal_db ujian_db penilaian_db)
cd microservices
npm install                     # installs concurrently
for s in api-gateway auth-service soal-service ujian-service penilaian-service; do (cd $s && npm install); done
npm run setup
npm start
```

### Environment variables

| Variable | Used by | Description |
|---|---|---|
| `DB_USER` | all services with a database | PostgreSQL user (default `postgres`) |
| `DB_PASSWORD` | all services with a database | PostgreSQL password, **required** |
| `DB_NAME` | monolithic | Database name (default `ujian_online`) |
| `DB_HOST`, `DB_PORT` | all services with a database | Database address. Set by Docker Compose; defaults to `localhost` and the original host ports |
| `SEED_USER_PASSWORD` | monolithic, auth-service | Password for the demo user `rafisatria`, **required** by the setup scripts |
| `PORT` | all services | HTTP port (defaults: gateway and monolith 3000, services 3001-3004) |
| `AUTH_SERVICE_URL`, `SOAL_SERVICE_URL`, `UJIAN_SERVICE_URL`, `PENILAIAN_SERVICE_URL` | api-gateway | Upstream service addresses (default `http://localhost:3001` to `:3004`) |

## API endpoints

All requests go to `http://localhost:3000`.

| Method | Path | Monolithic | Microservices | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Yes | auth-service | Log in with `username` and `password`, returns the user id and name |
| `GET` | `/api/soal` | Yes | soal-service | List all questions without the answer key |
| `POST` | `/api/ujian/submit` | Yes | ujian-service | Submit answers. See the note below |
| `GET` | `/api/penilaian/:user_id` | Yes | penilaian-service | Latest total score of a user |
| `GET` | `/api/users` | Yes | No | List all users (monolithic only) |

Example body for `POST /api/ujian/submit`:

```json
{
  "user_id": "<user id from /api/auth/login>",
  "jawaban_array": [
    { "soal_id": "<question id from /api/soal>", "jawaban_user": "C" },
    { "soal_id": "<question id from /api/soal>", "jawaban_user": "B" }
  ]
}
```

**Note:** in the monolith, `POST /api/ujian/submit` reads the answer key, stores the answers, calculates the score, and stores it in `penilaian` in one transaction. In the microservices version, ujian-service only stores the answers. See [Limitations](#limitations).

## Load test results

**Scenario:** `POST /api/ujian/submit` on port 3000, ramp-up 2 s, one request per virtual user, at 200, 500, and 1,000 users. Each scenario was run three times. Every number below comes from the JMeter summary CSVs in [`results/jmeter/`](results/jmeter/).

| Users | Architecture | Avg response time per run (ms) | Mean of 3 runs (ms) | Mean throughput (req/s) | Error rate |
|---:|---|---|---:|---:|---:|
| 200 | Monolithic | 8 / 8 / 8 | 8.0 | 100.84 | 0% |
| 200 | Microservices | 39 / 7 / 6 | 17.3 | 100.17 | 0% |
| 500 | Monolithic | 19 / 10 / 10 | 13.0 | 248.18 | 0% |
| 500 | Microservices | 7 / 7 / 6 | 6.7 | 249.17 | 0% |
| 1,000 | Monolithic | 196 / 34 / 43 | 91.0 | 491.37 | 0% |
| 1,000 | Microservices | 24 / 9 / 10 | 14.3 | 491.61 | 0% |

![Average response time](results/charts/Grafik_Response_Time.png)
![Throughput](results/charts/Grafik_Throughput.png)

What the data shows:

- **Response time:** the monolith had the lower mean at 200 users. The microservices version had the lower mean at 500 and 1,000 users. At 1,000 users the monolith's first run (196 ms) is much slower than its other two runs (34 and 43 ms).
- **Throughput:** almost identical for both architectures at every load level (see Limitations for why).
- **Errors:** no failed requests in any run.

CPU and memory samples recorded during the tests are in [`results/resource-usage/`](results/resource-usage/): `cpu_ram_*.csv` (CPU % and RAM in MB over time) and `docker_stats_*.csv` / `log_microservices.csv` (`docker stats` of the database containers).

### Re-running the load test

The test plans are in [`results/jmeter/test-plans/`](results/jmeter/test-plans/). They are the plans as last saved, so the thread and loop settings may not match the runs above; set them before running. The request body contains user and question IDs from the original database. IDs are generated randomly on every fresh setup, so replace them with IDs from `POST /api/auth/login` and `GET /api/soal` of your own instance.

## Limitations

- **The tested endpoint does different work in each architecture.** In the monolith, `POST /api/ujian/submit` also calculates and stores the score. In the microservices version it only stores the answers, and grading is not triggered. The response time comparison for this endpoint is therefore not like-for-like.
- **Throughput reflects the arrival rate, not maximum capacity.** With a 2 s ramp-up and one request per user, throughput is roughly the number of users divided by 2 s for both architectures (about 100, 250, and 500 req/s).
- **Small sample.** One endpoint, three runs per scenario, and no warm-up phase excluded. First runs show outliers (39 ms for microservices at 200 users, 196 ms for the monolith at 1,000 users).
- **Single machine.** JMeter, the Node.js services, and the databases ran on the same laptop and shared its CPU and memory (Docker reported 7.437 GiB of memory). Network calls between services were local.
- **Different runtime setup from this repository.** During the measurements the Node.js apps ran directly on the host, and only PostgreSQL ran in Docker. The full Docker Compose setup was added afterwards for reproducibility, so containerized results may differ.
- **Security was out of scope.** Passwords are stored and compared in plain text, `GET /api/users` has no authentication, there is no rate limiting, and CORS is open to all origins. This code is a research prototype, not production code.
- **No automated tests.**

## Author

**Rafi Satria Pradana**, Informatics graduate, Universitas Gunadarma

- LinkedIn: [linkedin.com/in/rafi-satria-pradana](https://www.linkedin.com/in/rafi-satria-pradana/)
- GitHub: [github.com/Vinviri](https://github.com/Vinviri)
- Portfolio: [vinviri.github.io/portofolio-rafi](https://vinviri.github.io/portofolio-rafi/)
