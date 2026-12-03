.PHONY: help install setup run unit-test test-api test-api-against

help:
	@echo "Backend RealWorld (Nitro + Prisma + Zod)"
	@echo ""
	@echo "  make install    instala dependencias (bun install)"
	@echo "  make setup      prepara Nitro, Prisma y la base local"
	@echo "  make run        servidor de desarrollo en :3000"
	@echo "  make unit-test  tests unitarios (bun test)"
	@echo "  make test-api   levanta el server y corre la suite Hurl"
	@echo "  make test-api-against HOST=http://...  corre Hurl contra un server ya arriba"

install:
	bun install

setup: install
	bun run prepare
	bun run db:generate
	bun run db:push

run:
	JWT_SECRET=dev-secret-cambiar-en-produccion bun run dev

unit-test:
	bun test

test-api:
	@set -e; \
	(JWT_SECRET=dev-secret-cambiar-en-produccion bun run dev) & \
	PID=$$!; \
	trap "kill $$PID 2>/dev/null || true" EXIT; \
	for i in $$(seq 1 30); do \
		curl -fsS http://localhost:3000/api/tags >/dev/null 2>&1 && break; \
		sleep 1; \
	done; \
	HOST=http://localhost:3000 bash specs/api/run-api-tests-hurl.sh

test-api-against:
	HOST=$${HOST:-http://localhost:3000} bash specs/api/run-api-tests-hurl.sh

clean:
	rm -rf node_modules .output .nitro .cache generated dev.db
