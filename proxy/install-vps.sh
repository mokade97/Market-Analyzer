#!/usr/bin/env bash
# One-shot installer for the Market-Analyzer data relay on a Debian/Ubuntu VPS (run as root).
# Result: https://<ip-with-dashes>.sslip.io:8443/?u=…
# Ports 80/443 may be occupied (e.g. by a VPN server) → cert is issued with acme.sh standalone while briefly stopping that
# service (BUSY_SVC, default VpnHoodServer; ~15 s, auto-renew every 60 days), then Caddy serves it on :8443.
set -euo pipefail
IP=$(curl -4 -s https://api.ipify.org || hostname -I | awk '{print $1}')
HOST="${RELAY_HOST:-$IP}"   # bare IP (LE shortlived IP cert, no DNS); set RELAY_HOST to use a hostname instead
command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs; }
BUSY_SVC="${BUSY_SVC:-VpnHoodServer}"
apt-get install -y -qq socat >/dev/null 2>&1 || true
if ! command -v caddy >/dev/null; then
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update && apt-get install -y caddy
fi
mkdir -p /opt/ma-relay && cp "$(dirname "$0")/relay.js" /opt/ma-relay/relay.js && cp "$(dirname "$0")/news.js" /opt/ma-relay/news.js
cat >/etc/systemd/system/ma-relay.service <<UNIT
[Unit]
Description=Market-Analyzer data relay
After=network.target
[Service]
ExecStart=/usr/bin/node --experimental-websocket /opt/ma-relay/relay.js
Restart=always
RestartSec=3
Environment=RELAY_PORT=8788
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now ma-relay
[ -x ~/.acme.sh/acme.sh ] || curl -s https://get.acme.sh | sh -s email=admin@"$HOST" >/dev/null
~/.acme.sh/acme.sh --set-default-ca --server letsencrypt >/dev/null
HOOKS=(); systemctl is-active --quiet "$BUSY_SVC" && HOOKS=(--pre-hook "systemctl stop $BUSY_SVC" --post-hook "systemctl start $BUSY_SVC")
PROF=(); [[ "$HOST" =~ ^[0-9.]+$ ]] && PROF=(--certificate-profile shortlived --days 3)
~/.acme.sh/acme.sh --upgrade >/dev/null 2>&1 || true
~/.acme.sh/acme.sh --issue --standalone -d "$HOST" --server letsencrypt "${PROF[@]}" "${HOOKS[@]}" || true
mkdir -p /etc/caddy/certs
~/.acme.sh/acme.sh --install-cert -d "$HOST" --ecc --fullchain-file /etc/caddy/certs/relay.crt --key-file /etc/caddy/certs/relay.key --reloadcmd "chown -R caddy:caddy /etc/caddy/certs; systemctl reload caddy || true"
chown -R caddy:caddy /etc/caddy/certs
printf '{\n  auto_https off\n}\nhttps://%s:8443 {\n  tls /etc/caddy/certs/relay.crt /etc/caddy/certs/relay.key\n  reverse_proxy 127.0.0.1:8788\n}\n' "$HOST" >/etc/caddy/Caddyfile
systemctl restart caddy; sleep 3
echo "Relay URL: https://$HOST:8443"; curl -s "https://$HOST:8443/health" && echo
