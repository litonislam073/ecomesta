#!/usr/bin/env bash
# Sync source + rebuild Ecomesta on the Contabo/shared-host VPS (OLS → :8480).
#
#   scripts/vps-shared-host-deploy.sh <sha> <image-tag>
#   # example: scripts/vps-shared-host-deploy.sh 5f105c9 20261201-5f105c9
#
# Expects /tmp/ecomesta-src-<sha>.tgz (git archive --prefix=ecomesta/).
#
# Safety for merchant custom domains (critical):
#   - Preserves infrastructure/nginx/custom-domains/*.conf across rsync --delete
#   - Requires docker-compose.shared-host.yml to mount that directory into nginx
#   - After nginx is up, re-provisions every ACTIVE CUSTOM_DOMAIN
#   - Fails the deploy if any active custom domain returns 503 / connection error
set -euo pipefail

SHA="${1:?sha}"
TAG="${2:?tag}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
PREV="$(cat /opt/ecomesta/.deploy-source-commit 2>/dev/null || echo unknown)"
TGZ="/tmp/ecomesta-src-${SHA}.tgz"
ROOT="/opt/ecomesta"

[[ -f "$TGZ" ]] || { echo "missing $TGZ"; exit 1; }
[[ -f "$ROOT/.env.production" ]] || { echo "missing .env.production"; exit 1; }

mkdir -p /opt/ecomesta-rollback "$ROOT/.deploy" "$ROOT/backups"

echo "==> backup current source (from $PREV)"
tar -C "$ROOT" -czf "/opt/ecomesta-rollback/src-${PREV}-${STAMP}.tgz" \
  --exclude=./backups --exclude=./.deploy --exclude=./node_modules \
  --exclude=./apps/*/node_modules --exclude=./packages/*/node_modules \
  --exclude=./apps/*/.next --exclude=./.tmp \
  .
ls -lh "/opt/ecomesta-rollback/src-${PREV}-${STAMP}.tgz"

echo "==> extract + rsync new source"
tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT
tar -xzf "$TGZ" -C "$tmpdir"
src="$tmpdir/ecomesta"
[[ -d "$src/apps" && -f "$src/docker-compose.prod.yml" ]]
[[ -f "$src/docker-compose.shared-host.yml" ]]
[[ -f "$src/scripts/provision-custom-domain-shared-host.sh" ]]
[[ -f "$src/scripts/sync-custom-domains-shared-host.sh" ]]
grep -q 'custom-domains:/etc/nginx/custom-domains' "$src/docker-compose.shared-host.yml" \
  || { echo "ERROR: incoming shared-host.yml missing custom-domains nginx mount — abort"; exit 2; }

# Git archive only ships *.example; live *.conf are VPS-local and gitignored.
# Without this, rsync --delete wipes merchant domains and storefronts return 503.
preserve_domains="$(mktemp -d)"
if compgen -G "$ROOT/infrastructure/nginx/custom-domains/*.conf" > /dev/null; then
  cp -a "$ROOT"/infrastructure/nginx/custom-domains/*.conf "$preserve_domains/" || true
  echo "preserved $(find "$preserve_domains" -name '*.conf' | wc -l) custom-domain conf(s)"
fi

rsync -a --delete \
  --exclude '.env.production' \
  --exclude '.env.production.bak*' \
  --exclude 'backups/' \
  --exclude '.deploy/' \
  --exclude '.deploy-source-commit' \
  --exclude 'node_modules/' \
  --exclude '.tmp/' \
  "$src"/ "$ROOT"/

mkdir -p "$ROOT/infrastructure/nginx/custom-domains"
if compgen -G "$preserve_domains/*.conf" > /dev/null; then
  cp -a "$preserve_domains"/*.conf "$ROOT/infrastructure/nginx/custom-domains/" || true
fi
rm -rf "$preserve_domains"

printf '%s\n' "$SHA" > "$ROOT/.deploy-source-commit"
chmod 600 "$ROOT/.env.production"
find "$ROOT/scripts" -type f -name '*.sh' -print0 | xargs -0 sed -i 's/\r$//' || true
chmod +x "$ROOT"/scripts/*.sh || true
mkdir -p /var/www/ecomesta-acme
echo "SYNC_OK tag=$TAG commit=$(cat "$ROOT/.deploy-source-commit")"

cd "$ROOT"
export IMAGE_TAG="$TAG" COMPOSE_BAKE=false
DC=(docker compose --env-file .env.production -f docker-compose.prod.yml -f docker-compose.shared-host.yml)
"${DC[@]}" config --quiet

stat_mem() {
  echo "[$(date -u +%H:%M:%S)] mem_avail=$(free -m | awk '/Mem:/{print $7}')MB disk_free=$(df -h / | awk 'NR==2{print $4}') load=$(cut -d' ' -f1 /proc/loadavg)"
}

for svc in api web merchant admin; do
  avail="$(free -m | awk '/Mem:/{print $7}')"
  if [[ "$avail" -lt 1200 ]]; then
    stat_mem
    echo "ABORT: less than 1.2GB RAM available before $svc"
    exit 3
  fi
  stat_mem
  echo "=== BUILD $svc"
  "${DC[@]}" build "$svc"
  rc=$?
  echo "=== DONE $svc rc=$rc"
  [[ $rc -eq 0 ]] || exit "$rc"
done

echo "=== BUILD migrate (api-tools)"
"${DC[@]}" build migrate

echo "==> ensure postgres/redis up"
"${DC[@]}" up -d --wait postgres redis

echo "==> pre-migration backup"
BACKUP_MODE=compose ENV_FILE=.env.production COMPOSE_FILE=docker-compose.prod.yml \
  ./scripts/backup-postgres.sh

echo "==> prisma migrate deploy"
"${DC[@]}" run --rm migrate

echo "==> start apps (+ recreate nginx for Docker DNS + custom-domains mount)"
"${DC[@]}" up -d --wait --no-build api web merchant admin
"${DC[@]}" up -d --force-recreate --no-deps nginx
"${DC[@]}" up -d --wait nginx

# Fail loud if the mount did not come back (shared-host !override regression).
docker inspect ecomesta-nginx-1 --format '{{range .Mounts}}{{.Destination}}{{"\n"}}{{end}}' \
  | grep -qx '/etc/nginx/custom-domains' \
  || { echo "ERROR: nginx missing /etc/nginx/custom-domains mount"; exit 4; }

echo "==> re-provision ACTIVE custom domains on the edge"
./scripts/sync-custom-domains-shared-host.sh

echo "==> health"
"${DC[@]}" exec -T api node -e \
  "fetch('http://127.0.0.1:3001/api/v1/health').then(r=>r.json()).then(j=>{const d=j.data;console.log('api',d.status,'database',d.services.database.status,'redis',d.services.redis.status);process.exit(d.status==='ok'?0:1)})"
"${DC[@]}" ps

echo "==> smoke platform"
for i in 1 2 3 4 5 6 7 8; do
  code="$(curl -s -o /dev/null -w '%{http_code}' https://api.ecomesta.com/api/v1/health || true)"
  echo "external_try${i}=${code}"
  [[ "$code" == "200" ]] && break
  sleep 5
done
curl -s -o /dev/null -w 'web=%{http_code}\n' https://ecomesta.com/ || true
curl -s -o /dev/null -w 'merchant=%{http_code}\n' https://merchant.ecomesta.com/login || true
curl -s -o /dev/null -w 'admin=%{http_code}\n' https://admin.ecomesta.com/login || true

echo "==> smoke ACTIVE custom domains (must not 503)"
DB_USER="$(docker exec ecomesta-postgres-1 printenv POSTGRES_USER 2>/dev/null || echo ecomesta)"
DB_NAME="$(docker exec ecomesta-postgres-1 printenv POSTGRES_DB 2>/dev/null || echo ecomesta)"
mapfile -t CUSTOM_HOSTS < <(docker exec ecomesta-postgres-1 \
  psql -U "$DB_USER" -d "$DB_NAME" -Atc \
  "SELECT hostname FROM domains WHERE type = 'CUSTOM_DOMAIN' AND status = 'ACTIVE' ORDER BY hostname;")
domain_fail=0
for host in "${CUSTOM_HOSTS[@]:-}"; do
  [[ -n "$host" ]] || continue
  code="000"
  for i in 1 2 3 4 5; do
    code="$(curl -s -o /dev/null -w '%{http_code}' "https://${host}/" || true)"
    [[ "$code" != "000" && "$code" != "502" && "$code" != "503" && "$code" != "504" ]] && break
    sleep 2
  done
  echo "custom ${host}=${code}"
  if [[ "$code" == "000" || "$code" == "502" || "$code" == "503" || "$code" == "504" ]]; then
    domain_fail=1
  fi
done
[[ "$domain_fail" -eq 0 ]] || {
  echo "ERROR: one or more merchant custom domains failed after deploy"
  exit 5
}

{
  printf '%s %s %s api,web,merchant,admin rebuilt; migrate; custom-domains synced+smoked; rollback src /opt/ecomesta-rollback/src-%s-%s.tgz\n' \
    "$TAG" "$SHA" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$PREV" "$STAMP"
} >> "$ROOT/.deploy/history"

echo
echo "DEPLOYED_OK $TAG"
