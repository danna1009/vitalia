# Vitalia — Guía de Configuración

## 1. Requisitos
- Node.js 18 o superior
- Una API key de Anthropic (https://console.anthropic.com)

## 2. Variables de entorno
Edita el archivo `.env.local` con tus valores:

```
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="<genera uno con: openssl rand -base64 32>"
ANTHROPIC_API_KEY="sk-ant-..."
```

## 3. Instalar dependencias
```bash
npm install
```

## 4. Crear la base de datos
```bash
npm run db:push
```

## 5. Iniciar en desarrollo
```bash
npm run dev
```
Abre http://localhost:3000 en el navegador.

## 6. Para producción (Vercel)
1. Sube el proyecto a GitHub
2. Importa en Vercel (vercel.com)
3. Agrega las variables de entorno en el dashboard de Vercel
4. Cambia `DATABASE_URL` a una base de datos PostgreSQL (Supabase, Neon, etc.)

## Flujo de la aplicación
1. El cuidador crea una cuenta → inicia sesión
2. Sube una foto del pie del paciente con buena iluminación
3. El sistema envía la imagen a Claude (IA de Anthropic)
4. Claude analiza y devuelve un resultado en semáforo: verde / amarillo / rojo
5. El resultado se guarda en el historial del cuidador

## Nota importante
Esta herramienta es de apoyo preventivo. No reemplaza el diagnóstico médico profesional.
