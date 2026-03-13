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
	npm ci
	npm run build