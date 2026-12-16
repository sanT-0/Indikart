#!/usr/bin/env bash
# Start everything Indikartz needs: Docker services + all 5 dev servers.
# Logs land in /tmp/indikart-*.log; check them if a port doesn't come up.
set -e
cd "$(dirname "$0")/.."

# Medusa needs Node 22.
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" && nvm use 22 >/dev/null

docker start indikart-postgres indikart-redis indikart-meilisearch 2>/dev/null \
  || docker compose up -d

(cd packages/medusa && npx medusa develop > /tmp/indikart-medusa.log 2>&1 &)
(cd apps/storefront && npx next dev > /tmp/indikart-storefront.log 2>&1 &)
(cd apps/vendor && npx next dev -p 3100 > /tmp/indikart-vendor.log 2>&1 &)
(cd apps/admin && npx next dev -p 3200 > /tmp/indikart-admin.log 2>&1 &)
(cd apps/supplier && npx next dev -p 3300 > /tmp/indikart-supplier.log 2>&1 &)

echo "Waiting for servers..."
for i in $(seq 1 60); do
  ok=1
  curl -sf http://localhost:9000/health >/dev/null 2>&1 || ok=0
  curl -sf http://localhost:3000 >/dev/null 2>&1 || ok=0
  curl -sf http://localhost:3100/login >/dev/null 2>&1 || ok=0
  curl -sf http://localhost:3200/login >/dev/null 2>&1 || ok=0
  curl -sf http://localhost:3300/login >/dev/null 2>&1 || ok=0
  [ $ok = 1 ] && break
  sleep 2
done

echo "backend    http://localhost:9000  (/tmp/indikart-medusa.log)"
echo "storefront http://localhost:3000  (/tmp/indikart-storefront.log)"
echo "vendor     http://localhost:3100  (/tmp/indikart-vendor.log)"
echo "admin      http://localhost:3200  (/tmp/indikart-admin.log)"
echo "supplier   http://localhost:3300  (/tmp/indikart-supplier.log)"
