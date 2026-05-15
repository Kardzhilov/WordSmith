.PHONY: dev setup build beasts sim updateProd docker-build docker-up docker-down docker-logs docker-restart backend-dev frontend-dev migrate

# ── Dev environment ──────────────────────────────────────────
dev:
	@docker compose up -d postgres mailpit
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
