# Production Deployment Guide — TVK Makkal Sevai (Tiruchengode 96)

Target environment: **Ubuntu 22.04 / 24.04 LTS VPS** running **Docker Engine + Docker Compose v2** with **Caddy** automatic HTTPS.

> **Security Note:** Only ports `80` and `443` (Caddy) are exposed publicly. `frontend` (`3000`), `backend` (`8000`), and `db` (`3306`) are isolated on the internal Docker bridge network, with MySQL TLS (`--require_secure_transport=ON`) enforced.

---

## 1. Ubuntu VPS Prerequisites & Firewall
```bash
sudo apt-get update && sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl gnupg git ufw

# Install Docker Engine & Compose plugin (official Docker repository)
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"

# Configure UFW firewall (SSH, HTTP, HTTPS only)
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
```

## 2. DNS Configuration
Before starting Caddy, point your domain's DNS records to the VPS public IP:
- `A` record: `your-domain.org` → `<VPS_PUBLIC_IP>`
- `AAAA` record (if IPv6 enabled): `your-domain.org` → `<VPS_PUBLIC_IPV6>`

## 3. Clone Repository & Configure Environment
```bash
git clone https://github.com/Gowshick017/TVK-MAKKAL-SEVAI.git
cd TVK-MAKKAL-SEVAI

cp .env.production.example .env
# Generate a 64-char JWT secret:
openssl rand -hex 32
```
Edit `.env` with your domain (`SITE_ADDRESS`, `CORS_ORIGINS`), least-privilege MySQL credentials (`MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`), and the generated `JWT_SECRET_KEY`. Never commit `.env`.

## 4. Build & Start Production Stack
```bash
docker compose build
docker compose up -d
docker compose ps
```

## 5. Run Alembic Migrations & Seed Verified Data
```bash
# Apply all non-destructive database migrations
docker compose exec backend alembic upgrade head

# Seed roles, AC-096 Tiruchengode, 33 wards, 24 Gram Panchayats, categories, and bounded OSM streets
docker compose exec backend python scripts/import_tiruchengode_datasets.py
```

## 6. Provision Initial Admin / Staff Account
```bash
# Interactive getpass prompt (never passes plaintext password on CLI history)
docker compose exec -it backend python scripts/provision_staff.py \
  --email admin@your-domain.org \
  --name "Constituency Admin" \
  --role admin
```

## 7. Verify Deployment
```bash
# Health check through Caddy HTTPS reverse proxy
curl -fsS https://your-domain.org/api/v1/health

# Verify 33 Tiruchengode wards
curl -fsS https://your-domain.org/api/v1/geography/wards | head -c 300
```

## 8. Backup & Restore
```bash
chmod +x deploy/scripts/backup.sh deploy/scripts/restore.sh

# Take a consistent MySQL TLS dump + private_uploads archive
./deploy/scripts/backup.sh ./backups

# Restore from backup
./deploy/scripts/restore.sh ./backups/db_YYYYMMDDTHHMMSSZ.sql.gz ./backups/uploads_YYYYMMDDTHHMMSSZ.tar.gz
```
Recommended cron (`crontab -e`) for daily 02:00 UTC backups:
```cron
0 2 * * * cd /opt/TVK-MAKKAL-SEVAI && ./deploy/scripts/backup.sh /opt/backups >> /var/log/tvk-backup.log 2>&1
```

## 9. Updates & Rollback
**Update:**
```bash
./deploy/scripts/backup.sh ./backups
git pull --ff-only origin main
docker compose build
docker compose up -d
docker compose exec backend alembic upgrade head
```

**Rollback:**
```bash
git checkout <PREVIOUS_COMMIT_SHA>
docker compose build
docker compose up -d
# If a schema rollback is required:
# docker compose exec backend alembic downgrade -1
# Or restore the pre-update backup via ./deploy/scripts/restore.sh
```
