@echo off
echo Iniciando Vitalia en http://localhost:3001 ...
set NODE_TLS_REJECT_UNAUTHORIZED=0
set NEXT_TELEMETRY_DISABLED=1
set DATABASE_URL=file:./dev.db
npx next dev -p 3001
