# موقع توقيع IPA
## Linux (مستحسن)
وجّه النطاق للخادم، ثم `cp .env.example .env` وعدّله، ثم `docker compose up -d --build`.
## macOS
Node 22.13 أو أحدث: `npm install` ثم `set -a; . ./.env; set +a; npm start`. يحتاج HTTPS أمامه للتثبيت.
على macOS تُحذف إضافات التطبيق (PlugIns و Watch).
