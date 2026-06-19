#!/bin/bash
# ============================================================
#  ELITE SECURITY V2 — Setup
#  sudo bash setup.sh
# ============================================================

[ "$EUID" -ne 0 ] && echo "Run as root: sudo bash setup.sh" && exit 1

GREEN='\033[0;32m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()   { echo -e "${GREEN}[✓]${NC} $1"; }
info() { echo -e "${BLUE}[→]${NC} $1"; }

KALI_USER="${SUDO_USER:-kali}"
INSTALL_DIR="/opt/elite_security"
FRONTEND_DIR="/home/$KALI_USER/myapp"   # ← عدّل لو اسم مشروعك مختلف
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

KALI_IP=$(hostname -I | awk '{print $1}')

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   ELITE SECURITY V2 — SETUP          ║"
echo "╚══════════════════════════════════════╝"
echo "  IP: $KALI_IP | User: $KALI_USER"
echo ""

# ── 1. System packages ──────────────────────────────────────
info "Installing packages..."
apt-get update -qq
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq \
    tshark nmap arp-scan ebtables iptables \
    aircrack-ng iw net-tools \
    python3 python3-pip python3-venv nodejs npm

echo "wireshark-common wireshark-common/install-setuid boolean true" | debconf-set-selections
dpkg-reconfigure -p critical wireshark-common 2>/dev/null || true
usermod -aG wireshark "$KALI_USER" 2>/dev/null || true
ok "Packages installed"

# ── 2. Python venv ──────────────────────────────────────────
info "Setting up Python venv..."
mkdir -p "$INSTALL_DIR"
[ ! -d "$INSTALL_DIR/venv" ] && python3 -m venv "$INSTALL_DIR/venv"
"$INSTALL_DIR/venv/bin/pip" install --upgrade pip -q
"$INSTALL_DIR/venv/bin/pip" install fastapi "uvicorn[standard]" pydantic pyserial psutil scapy -q
ok "Python venv ready"

# ── 3. Copy Security scripts ────────────────────────────────
info "Copying Security scripts..."
cp -r "$SCRIPT_DIR/Security" "$INSTALL_DIR/"
ok "Security scripts → $INSTALL_DIR/Security"

# ── 4. Copy Backend ─────────────────────────────────────────
info "Copying Backend..."
mkdir -p "$INSTALL_DIR/backend/app"
cp "$SCRIPT_DIR/backend/app/main.py" "$INSTALL_DIR/backend/app/main.py"
ok "FastAPI backend → $INSTALL_DIR/backend/app"

# ── 5. Frontend patches ─────────────────────────────────────
if [ -d "$FRONTEND_DIR" ]; then
    info "Patching frontend..."
    cat > "$FRONTEND_DIR/.env.local" << ENVEOF
VITE_API_URL=http://${KALI_IP}:8000
ENVEOF
    cp "$SCRIPT_DIR/frontend/vite.config.js" "$FRONTEND_DIR/" 2>/dev/null

    FSRC="$FRONTEND_DIR/src"
    PSRC="$SCRIPT_DIR/frontend/src"
    cp "$PSRC/api/api.js"                    "$FSRC/api/api.js"                    2>/dev/null
    cp "$PSRC/Components/DashHome.jsx"       "$FSRC/Components/DashHome.jsx"       2>/dev/null
    cp "$PSRC/Components/Devices.jsx"        "$FSRC/Components/Devices.jsx"        2>/dev/null
    cp "$PSRC/Components/ProtectedRoute.jsx" "$FSRC/Components/ProtectedRoute.jsx" 2>/dev/null
    cp "$PSRC/Context/AuthContext.jsx"       "$FSRC/Context/AuthContext.jsx"       2>/dev/null
    ok "Frontend patched → $FRONTEND_DIR"
else
    echo "[!] Frontend not found at $FRONTEND_DIR — set FRONTEND_DIR in setup.sh"
fi

# ── 6. Systemd services ─────────────────────────────────────
info "Creating services..."

cat > /etc/systemd/system/elite-backend.service << EOF
[Unit]
Description=ELITE Security FastAPI Backend
After=network.target

[Service]
User=$KALI_USER
WorkingDirectory=$INSTALL_DIR/backend/app
ExecStart=$INSTALL_DIR/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1
Restart=always
RestartSec=5
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/elite-security.service << EOF
[Unit]
Description=ELITE Security Daemon
After=elite-backend.service
Wants=elite-backend.service

[Service]
User=root
WorkingDirectory=$INSTALL_DIR/Security
ExecStart=$INSTALL_DIR/venv/bin/python3 $INSTALL_DIR/Security/daemon/wireless_daemon.py
Restart=always
RestartSec=10
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable elite-backend elite-security
ok "Services created & enabled"

# ── 7. Permissions ──────────────────────────────────────────
chown -R "$KALI_USER:$KALI_USER" "$INSTALL_DIR"
ok "Permissions set"

# ── Done ────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════╗"
echo "║   SETUP COMPLETE ✅                  ║"
echo "╚══════════════════════════════════════╝"
echo ""
echo "  Backend API : http://$KALI_IP:8000"
echo "  Swagger     : http://$KALI_IP:8000/docs"
echo "  Dashboard   : http://$KALI_IP:5173"
echo ""
echo "  ── Start ───────────────────────────"
echo "  sudo systemctl start elite-backend"
echo "  sudo systemctl start elite-security"
echo "  cd $FRONTEND_DIR && npm run dev"
echo ""
echo "  ── Logs ────────────────────────────"
echo "  sudo journalctl -u elite-backend  -f"
echo "  sudo journalctl -u elite-security -f"
echo ""
