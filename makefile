.PHONY: start

start:
	npm run dev -- --host 0.0.0.0

setup:
	npm install

build:
	npm run build

beasts:
	npm run generate-bestiary

sim:
	npm run combat-sim -- $(ARGS)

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