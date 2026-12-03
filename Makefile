.PHONY: help setup install env gen gen-tokens feature check typecheck lint format test prebuild run-ios run-android ios android start clean

help:
	@echo "Available commands:"
	@echo "  make run-ios               One-shot: yarn install + .env + gen Figma tokens + build & launch iOS"
	@echo "  make run-android           One-shot: yarn install + .env + gen Figma tokens + build & launch Android"
	@echo "  make setup                 Install deps (yarn), create .env, generate Figma tokens, verify"
	@echo "  make install               Run yarn install"
	@echo "  make gen                   Generate TypeScript tokens from design-tokens/"
	@echo "  make gen-tokens            Generate TypeScript tokens from design-tokens/"
	@echo "  make feature name=<name>   Generate a Clean Architecture feature skeleton"
	@echo "  make check                 Run typecheck, lint, and unit tests"
	@echo "  make format                Format source files with Prettier"
	@echo "  make prebuild              Generate native ios/ and android/ projects via Expo"
	@echo "  make ios                   Start Metro & open iOS (when native build is already installed)"
	@echo "  make android               Start Metro & open Android (when native build is already installed)"
	@echo "  make start                 Start Expo Metro server"
	@echo "  make clean                 Remove generated caches (.expo, ios, android)"

setup: install env gen check
	@echo "✅ Project setup complete!"

run-ios: install env gen
	npx expo run:ios

run-android: install env gen
	npx expo run:android

install:
	yarn install

env:
	@if [ ! -f .env ]; then cp .env.example .env && echo "Created .env from .env.example"; else echo ".env already exists"; fi

gen: gen-tokens

gen-tokens:
	yarn gen:tokens

feature:
	@if [ -z "$(name)" ]; then echo "Error: pass feature name, e.g. make feature name=profile"; exit 1; fi
	yarn gen:feature $(name)

check: typecheck lint test

typecheck:
	yarn typecheck

lint:
	yarn lint

format:
	yarn format

test:
	yarn test

prebuild:
	npx expo prebuild

ios:
	yarn ios

android:
	yarn android

start:
	yarn start

clean:
	rm -rf .expo ios android
