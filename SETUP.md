# Vitalia — Guía de Configuración

## 1. Requisitos
- Node.js 18 o superior
- Python 3.11 (para el microservicio de inferencia) o Docker

## 2. Variables de entorno
Crea `.env.local` (variables para Next.js) **y** `.env` (Prisma CLI solo lee `.env`,
no `.env.local`, así que `DATABASE_URL` debe estar en ambos):

`.env.local`:
```
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="<genera uno con: openssl rand -base64 32>"
INFERENCE_SERVICE_URL="http://localhost:8000"
```

`.env`:
```
DATABASE_URL="file:./dev.db"
```

## 3. Instalar dependencias
```bash
npm install
```

## 4. Crear la base de datos
```bash
npm run db:push
```

## 5. Levantar el microservicio de inferencia (U-Net + ResNet18)
El endpoint `/api/analyze` llama a un microservicio Python (FastAPI) que sirve los
checkpoints reales entrenados en el notebook (`unet_resnet50.pth` para segmentación,
`resnet18_cls.pth` para clasificación de las 7 clases). Debe estar corriendo en
`INFERENCE_SERVICE_URL` (por defecto `http://localhost:8000`) antes de subir una foto.

**Opción A — Docker (recomendada):**
```bash
cd service
docker build -t vitalia-inference .
docker run -p 8000:8000 vitalia-inference
```

**Opción B — Python local:**
```bash
cd service
python -m venv .venv
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Verifica que responda en http://localhost:8000/health

## 6. Iniciar el frontend en desarrollo
```bash
npm run dev
```
Abre http://localhost:3000 en el navegador.

## 7. Para producción (Vercel)
1. Sube el proyecto a GitHub
2. Importa en Vercel (vercel.com)
3. Agrega las variables de entorno en el dashboard de Vercel
4. Cambia `DATABASE_URL` a una base de datos PostgreSQL (Supabase, Neon, etc.) y el
   `provider` en `prisma/schema.prisma` de `sqlite` a `postgresql` (en local se usa
   SQLite para no requerir un servidor de base de datos aparte)
5. Despliega el microservicio de `service/` por separado (Render, Fly.io, un VPS, etc.)
   y apunta `INFERENCE_SERVICE_URL` a esa URL.

## Flujo de la aplicación
1. El usuario crea una cuenta → inicia sesión
2. Sube una foto de la herida con buena iluminación
3. El sistema envía la imagen al microservicio de inferencia
4. **Módulo A (U-Net + ResNet50):** segmenta el área de la herida (píxel a píxel)
5. **Módulo B (ResNet18):** clasifica la imagen en una de 7 categorías (Abrasión,
   Hematoma, Quemadura, Corte, Uña encarnada, Laceración, Herida punzante) con un
   nivel de confianza
6. El resultado se guarda en el historial del usuario

## Nota importante
Esta herramienta es de apoyo preventivo. No reemplaza el diagnóstico médico profesional.

## Nota técnica (estado del modelo)
El endpoint `/api/analyze` consume el microservicio en `service/` (FastAPI + PyTorch),
que carga los checkpoints entrenados en el notebook `Deteccion_Heridas_UPAO_2026`:
U-Net+ResNet50 para segmentación (`service/checkpoints/unet_resnet50.pth`) y ResNet18
para clasificación de las 7 clases (`service/checkpoints/resnet18_cls.pth`). El texto
de título/descripción/recomendación se genera con plantillas locales en `route.ts` a
partir de la clase, confianza y % de cobertura devueltos por el modelo — el pipeline
ya no depende de un LLM externo (Groq/Anthropic/Google), a diferencia de versiones
anteriores del MVP.
