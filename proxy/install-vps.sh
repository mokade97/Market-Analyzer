#!/usr/bin/env bash
# One-shot installer for the Market-Analyzer data relay on a Debian/Ubuntu VPS (run as root).
# Result: https://<ip-with-dashes>.sslip.io/?u=…  (Caddy auto-TLS via Let's Encrypt, no domain purchase needed)
set -euo pipefail
IP=$(curl -4 -s https://api.ipify.org || hostname -I | awk '{print $1}')
HOST="${RELAY_HOST:-${IP//./-}.sslip.io}"
command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs; }
if ! command -v caddy >/dev/null; then
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update && apt-get install -y caddy
fi
mkdir -p /opt/ma-relay && cp "$(dirname "$0")/relay.js" /opt/ma-relay/relay.js
cat >/etc/systemd/system/ma-relay.service <<UNIT
[Unit]
Description=Market-Analyzer data relay
After=network.target
[Service]
ExecStart=/usr/bin/node /opt/ma-relay/relay.js
Restart=always
RestartSec=3
Environment=RELAY_PORT=8788
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now ma-relay
printf '%s {\n  reverse_proxy 127.0.0.1:8788\n}\n' "$HOST" >/etc/caddy/Caddyfile
systemctl restart caddy
sleep 8
echo "Relay URL: https://$HOST"; curl -s "https://$HOST/health" && echo
