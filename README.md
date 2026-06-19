# ELITE Security V2

## Structure
```
ELITE_V2/
├── Security/              ← الـ scripts بتاعتك كما هي
│   ├── capture/
│   ├── detection/
│   ├── incident/
│   ├── response/
│   ├── system_monitor/
│   ├── integration/       ← api_client محدث لـ FastAPI :8000
│   ├── daemon/
│   ├── config/
│   └── logs/
├── backend/
│   └── app/main.py        ← FastAPI على port 8000
├── frontend/src/          ← patches للـ React project
└── setup.sh               ← setup بأمر واحد
```

## تشغيل
```bash
# 1. عدّل FRONTEND_DIR في setup.sh
nano setup.sh

# 2. Setup
sudo bash setup.sh

# 3. شغّل
sudo systemctl start elite-backend
sudo systemctl start elite-security
cd ~/myapp && npm run dev
```
