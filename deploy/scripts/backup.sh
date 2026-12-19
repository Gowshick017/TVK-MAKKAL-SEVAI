#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "${BACKUP_DIR}"

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

echo "[1/2] Backing up MySQL database ${MYSQL_DATABASE:-tvk_tiruchengode}..."
docker compose exec -T db mysqldump \
  --ssl-mode=REQUIRED \
  --single-transaction \
  --routines \
  --triggers \
  -u"${MYSQL_USER}" \
  -p"${MYSQL_PASSWORD}" \
  "${MYSQL_DATABASE:-tvk_tiruchengode}" | gzip > "${BACKUP_DIR}/db_${TIMESTAMP}.sql.gz"

echo "[2/2] Backing up private attachments volume..."
docker compose run --rm --no-deps -T \
  -v "$(cd "${BACKUP_DIR}" && pwd):/backup" \
  backend tar -czf "/backup/uploads_${TIMESTAMP}.tar.gz" -C /app/storage/private_uploads .

echo "Backup complete:"
echo "  ${BACKUP_DIR}/db_${TIMESTAMP}.sql.gz"
echo "  ${BACKUP_DIR}/uploads_${TIMESTAMP}.tar.gz"
