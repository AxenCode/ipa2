#!/bin/bash
# على خادم Ubuntu، من داخل مجلد المشروع: sudo bash install.sh
set -euo pipefail
cd "$(dirname "$0")"
command -v docker >/dev/null || { apt-get update; apt-get install -y curl; curl -fsSL https://get.docker.com | sh; }
if [ ! -f .env ]; then
  read -rp "الدومين (مثال sign.example.com): " D
  read -rp "بريد المدير: " E
  read -rsp "كلمة مرور المدير (8 أحرف على الأقل): " P; echo
  if [ ${#P} -lt 8 ] || [[ $P == *"'"* ]]; then echo "كلمة مرور غير مقبولة (قصيرة أو فيها ')"; exit 1; fi
  umask 077
  printf "SECRET_KEY=%s\nADMIN_EMAIL='%s'\nADMIN_PASSWORD='%s'\nDOMAIN=%s\nBASE_URL=https://%s\n" "$(openssl rand -hex 32)" "$E" "$P" "$D" "$D" > .env
fi
docker compose up -d --build
docker compose ps
echo "تم. افتح: https://$(grep '^DOMAIN=' .env | cut -d= -f2)"
