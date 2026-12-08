# Chat Backend — API REST + Socket.IO con arquitectura MVC

Backend de mensajería en tiempo real construido con **Bun**, **Express 5**, **Socket.IO 4**, **PostgreSQL 17**, **Prisma 7** y **Zod**. Implementa registro e inicio de sesión con JWT, conversaciones, historial paginado y entrega de mensajes en tiempo real a los participantes.

## Requisitos

- [Bun](https://bun.sh/) 1.4 o superior
- Docker con Docker Compose
- Puerto `3000` libre para la API y puerto `5433` para PostgreSQL

## Puesta en marcha

```bash
# 1. Dependencias
bun install

# 2. Variables de entorno
cp .env.example .env        # En Windows: Copy-Item .env.example .env

# 3. PostgreSQL
docker compose up -d
docker compose ps           # espera el estado healthy

# 4. Migraciones y cliente Prisma (solo la primera vez o al cambiar el esquema)
bun run db:migrate --name init
bun run db:generate

# 5. Servidor en modo desarrollo
bun run dev
```

Comprueba la conexión a la base de datos:

```bash
curl http://localhost:3000/api/health
# {"status":"ok"}
```

## Variables de entorno

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `PORT` | Puerto HTTP de la API | `3000` |
| `DATABASE_URL` | Cadena de conexión de PostgreSQL | `postgresql://chat:chat_dev_password@localhost:5433/chat_db` |
| `JWT_SECRET` | Clave HS256 de al menos 32 caracteres | cadena aleatoria |
| `CLIENT_ORIGIN` | Origen permitido por CORS | `http://localhost:5173` |

El archivo `.env` no se versiona. `.env.example` documenta las variables sin secretos reales.

## Scripts

| Comando | Acción |
| --- | --- |
| `bun run dev` | Servidor con recarga automática |
| `bun run start` | Servidor sin recarga |
| `bun run db:migrate --name <nombre>` | Crea y aplica una migración |
| `bun run db:generate` | Genera Prisma Client |
| `bun run db:studio` | Abre Prisma Studio |
| `bun run test:chat <token> <conversationId>` | Cliente de chat por terminal |
| `bun scripts/verify.js` | Batería de pruebas automáticas (requiere el servidor activo) |

## API REST

Todas las rutas de chat requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/health` | Comprueba PostgreSQL con `SELECT 1` |
| `POST` | `/api/auth/register` | Crea usuario (201, `user` + `token`) |
| `POST` | `/api/auth/login` | Inicia sesión (200, `user` + `token`) |
| `GET` | `/api/users` | Lista usuarios distintos al autenticado |
| `POST` | `/api/conversations` | Crea una conversación e incluye al creador |
| `GET` | `/api/conversations` | Lista las conversaciones del usuario |
| `GET` | `/api/conversations/:id/messages?limit=30&before=<uuid>` | Historial paginado |
| `POST` | `/api/conversations/:id/messages` | Guarda un mensaje y emite `message:new` |

Códigos de error: `400` entradas inválidas, `401` autenticación inválida, `403` acceso a una conversación ajena, `404` ruta inexistente, `409` correo duplicado, `500` error interno.

## Socket.IO

Conexión en el mismo host del backend (sin `/api`), con el JWT en `auth.token`:

```js
const socket = io("http://localhost:3000", { auth: { token } });
```

| Dirección | Evento | Carga |
| --- | --- | --- |
| Cliente → servidor | `message:send` | `{ conversationId, content }` + callback de confirmación |
| Servidor → clientes | `message:new` | Mensaje con `id`, `conversationId`, `content`, `createdAt` y `sender` |

La confirmación tiene la forma `{ ok: true, message }` o `{ ok: false, error }`. El mensaje se guarda antes de emitirse y solo se envía a las salas `user:<id>` de los participantes.

## Cliente de terminal

Con el servidor activo y dos usuarios registrados:

```bash
# Terminal 2
bun run test:chat "TOKEN_JUNIOR" "ID_CONVERSACION"

# Terminal 3
bun run test:chat "TOKEN_ANA" "ID_CONVERSACION"
```

Cada cliente muestra los mensajes de la conversación y permite enviar líneas de texto.

## Pruebas

El script `scripts/verify.js` registra usuarios temporales y comprueba registro, login, duplicados, autorización, mensajes, paginación, permisos y eventos Socket.IO:

```bash
bun scripts/verify.js
```

Resultado esperado: `21 pruebas correctas, 0 fallidas`.

## Estructura

```text
chat-backend/
├── prisma/
│   ├── migrations/              # Migración inicial aplicada
│   └── schema.prisma            # User, Conversation, ConversationMember, Message
├── scripts/
│   ├── test-chat.js             # Cliente de terminal
│   └── verify.js                # Pruebas automatizadas
├── src/
│   ├── config/                  # Validación de entorno y Prisma
│   ├── controllers/             # Entrada HTTP y respuestas JSON
│   ├── middlewares/             # JWT y manejo centralizado de errores
│   ├── routes/                  # Definición de endpoints
│   ├── services/                # Lógica compartida REST/Socket.IO
│   ├── sockets/                 # Autenticación y eventos del chat
│   ├── utils/                   # HttpError, JWT y campos públicos
│   ├── validators/              # Esquemas Zod
│   ├── app.js                   # Configuración de Express
│   └── server.js                # Servidor HTTP compartido con Socket.IO
├── compose.yaml
├── prisma.config.js
└── package.json
```

## Notas de seguridad

- `senderId` se obtiene siempre del JWT; se ignora cualquier valor enviado por el cliente.
- Antes de leer o escribir mensajes se verifica la pertenencia con `ConversationMember`.
- Las respuestas nunca incluyen el hash de la contraseña.
- El token expira a las 8 horas; las conexiones Socket.IO se desconectan al vencer.
- `.env`, `node_modules/` y los artefactos de prueba locales están excluidos del repositorio.
