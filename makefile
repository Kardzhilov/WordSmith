.PHONY: dev setup build beasts sim updateProd docker-build docker-up docker-down docker-logs docker-restart backend-dev frontend-dev migrate WipeDB ListUsers

# ── Dev environment ──────────────────────────────────────────
# Postgres data lives in the `pgdata` docker volume and persists across
# `make dev` runs / container restarts. To wipe the database (drop all users,
# characters, parties, etc.) use `make WipeDB`.
dev:
	@docker compose up -d postgres mailpit
	@echo "Waiting for postgres to be ready..."
	@until docker compose exec -T postgres pg_isready -U wordsmith -d wordsmith >/dev/null 2>&1; do sleep 1; done
	@npm -w @wordsmith/backend run prisma:deploy
	@npm -w @wordsmith/backend run seed:dev
	@echo ""
	@echo "  WordSmith Dev"
	@echo "  ─────────────────────────────────"
	@echo "  App:     http://localhost:5173"
	@echo "  Backend: http://localhost:3000"
	@echo "  Mailpit: http://localhost:8025"
	@echo "  ─────────────────────────────────"
	@echo ""
	@npm -w @wordsmith/backend run dev & npm -w @wordsmith/frontend run dev -- --host 0.0.0.0 & wait

frontend-dev:
	npm -w @wordsmith/frontend run dev -- --host 0.0.0.0

backend-dev:
	npm -w @wordsmith/backend run dev

setup:
	npm install

build:
	npm run build

beasts:
	npm -w @wordsmith/frontend run generate-bestiary

sim:
	npm run combat-sim -- $(ARGS)

migrate:
	npm -w @wordsmith/backend run prisma:migrate

# Destroy the local dev database (drops the docker volume) and recreate it
# from scratch with all migrations re-applied. Use when test data is in a
# bad state or you want a clean slate.
WipeDB:
	@echo "Stopping postgres and removing pgdata volume..."
	@docker compose stop postgres
	@docker compose rm -f postgres
	@docker volume rm -f wordsmith_pgdata || true
	@echo "Starting fresh postgres..."
	@docker compose up -d postgres
	@echo "Waiting for postgres to be ready..."
	@until docker compose exec -T postgres pg_isready -U wordsmith -d wordsmith >/dev/null 2>&1; do sleep 1; done
	@echo "Applying migrations..."
	@npm -w @wordsmith/backend run prisma:migrate
	@echo "Database wiped and re-migrated."

# List all users currently in the local dev DB. Passwords are stored as bcrypt
# hashes and cannot be recovered. Test users created via the e2e helper all use
# the constant password `e2e-test-password-1234`. The dev seed (`make dev`)
# creates test@test.test … test5@test.test, all using `TestPass123!`.
ListUsers:
	@docker compose exec -T postgres psql -U wordsmith -d wordsmith -P pager=off -c \
		"SELECT email, \"displayName\", (\"emailVerifiedAt\" IS NOT NULL) AS verified, \"createdAt\" FROM \"User\" ORDER BY \"createdAt\" DESC;"
	@echo ""
	@echo "Note: passwords are bcrypt hashes and cannot be reversed."
	@echo "      Test users seeded via tests/e2e helpers use: e2e-test-password-1234"
	@echo "      Dev-seeded accounts (test@test.test … test5@test.test) use: TestPass123!"

updateProd:
	git pull origin main
	docker compose down
	docker compose build
	docker compose up -d

# ── Docker (production) ──────────────────────────────────────
docker-build:
	docker compose build

docker-up:
	docker compose up -d

docker-down:
	docker compose down

docker-logs:
	docker compose logs -f

docker-restart: docker-down docker-up
