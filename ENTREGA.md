# Entrega — Chat en tiempo real (REST + Socket.IO)

Práctica de backend y frontend para un chat en tiempo real con autenticación JWT, conversaciones, historial persistente y mensajes en vivo.

**Autor:** Isaac Alberca  
**Fecha de ejecución:** 8 de diciembre de 2026

## Informes

- [Informe del backend](docs/INFORME_BACKEND.md)
- [Informe del frontend](docs/INFORME_FRONTEND.md)
- [Índice de documentación y evidencias](docs/README.md)

## Resultados

- **Backend:** 21/21 pruebas correctas (`bun scripts/verify.js`), sin errores de tipos (`bun check`).
- **Frontend:** 16/16 pruebas E2E correctas con dos cuentas y una tercera cuenta para permisos.
- **Compilación:** `bun --bun run build` correcta.
- **Persistencia:** PostgreSQL 17 en Docker, contenedor saludable.
- **Seguridad:** lectura y escritura de una conversación ajena rechazadas con HTTP 403.

![Dos ventanas conversando](docs/evidencias/frontend/14-dos-ventanas-conversando.png)

## Estructura

```text
sockets-backend-chat/
├── chat-backend/        # API REST + Socket.IO + Prisma/PostgreSQL
├── chat-frontend/       # Cliente React + Vite + Tailwind CSS
├── docs/                # Informes y evidencias
├── README.md            # Guía del taller de backend
└── frontend.md          # Guía del taller de frontend
```

## Inicio rápido

Backend:

```bash
cd chat-backend
docker compose up -d
bun install
bun run db:generate
bun run db:migrate --name init   # solo si la base está nueva
bun run dev
```

Frontend:

```bash
cd chat-frontend
bun install
# .env.local: VITE_BACKEND_URL=http://localhost:3000
bun --bun run dev --host localhost --port 5173 --strictPort
```

Abrir [http://localhost:5173](http://localhost:5173). El backend debe estar activo en [http://localhost:3000](http://localhost:3000).

## Evidencias

Las capturas, los logs y los resultados legibles por máquina están en [`docs/evidencias/`](docs/evidencias/). No se incluyen tokens, contraseñas ni archivos `.env`.
