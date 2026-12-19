#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <db_backup.sql.gz> <uploads_backup.tar.gz>"
  exit 1
fi

DB_BACKUP="$1"
UPLOADS_BACKUP="$2"

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

echo "[1/2] Restoring MySQL database ${MYSQL_DATABASE:-tvk_tiruchengode}..."
gunzip -c "${DB_BACKUP}" | docker compose exec -T db mysql \
  --ssl-mode=REQUIRED \
  -u"${MYSQL_USER}" \
  -p"${MYSQL_PASSWORD}" \
  "${MYSQL_DATABASE:-tvk_tiruchengode}"

echo "[2/2] Restoring private attachments volume..."
BACKUP_ABS_DIR="$(cd "$(dirname "${UPLOADS_BACKUP}")" && pwd)"
BACKUP_FILE="$(basename "${UPLOADS_BACKUP}")"
docker compose run --rm --no-deps -T \
  -v "${BACKUP_ABS_DIR}:/backup:ro" \
  backend tar -xzf "/backup/${BACKUP_FILE}" -C /app/storage/private_uploads

echo "Restore completed successfully."
