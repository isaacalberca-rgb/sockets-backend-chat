# Informe del backend — Chat en tiempo real con arquitectura MVC

**Proyecto:** `chat-backend`  
**Stack:** Bun 1.4.4 · Express 5.3.0 · Socket.IO 4.8.4 · Prisma 7.10.1 · PostgreSQL 17 · Zod 4.6.7  
**Fecha de ejecución:** 8 de diciembre de 2026  
**Autor:** Isaac Alberca

## 1. Resumen

Se implementó el backend completo del laboratorio con arquitectura MVC: autenticación con JWT, registro e inicio de sesión, consulta de usuarios, creación de conversaciones con verificación de pertenencia, persistencia de mensajes en PostgreSQL mediante Prisma, historial paginado y comunicación en tiempo real con Socket.IO.

La verificación automatizada `bun scripts/verify.js` ejecutó **21 comprobaciones y todas finalizaron correctamente**. La verificación de tipos `bun check` terminó sin errores y el servicio de salud respondió `{"status":"ok"}` con PostgreSQL 17 activo en Docker.

## 2. Funcionalidad implementada

- Registro y login con contraseñas protegidas mediante bcrypt y tokens JWT HS256 de 8 horas.
- Middleware de autenticación para las rutas REST y autenticación de la conexión Socket.IO.
- Listado de usuarios sin exponer contraseñas.
- Creación y listado de conversaciones; el creador se agrega automáticamente como participante.
- Verificación de pertenencia mediante `ConversationMember` antes de leer o escribir mensajes.
- Mensajes por REST y por Socket.IO usando el mismo servicio `createMessage`.
- Historial paginado con `limit`, `before` y `nextCursor`.
- Salas `user:<id>` y evento `message:new` para los participantes conectados.
- Expiración de la conexión Socket.IO cuando vence el JWT.
- Manejo centralizado de errores y validación de entradas con Zod.
- Migración inicial de Prisma aplicada y script de verificación reproducible.

## 3. Matriz de pruebas

| Prueba | Resultado esperado | Resultado real | Estado |
| --- | --- | --- | --- |
| Registro y login | `201` al registrar y `200` al iniciar sesión. | Registro con `user` y `token`; login con token nuevo. | ✅ |
| Correo duplicado | `409` sin crear otro usuario. | Segundo registro del mismo correo devolvió `409`. | ✅ |
| Contraseña incorrecta | `401`. | Login con contraseña errónea devolvió `401`. | ✅ |
| Token ausente o inválido | `401` en REST y rechazo en Socket.IO. | REST devolvió `401`; Socket.IO rechazó la conexión. | ✅ |
| Usuarios | No exponer contraseñas y excluir al autenticado. | `GET /api/users` devolvió solo datos públicos. | ✅ |
| Conversaciones | Validar participantes, deduplicar e incluir al creador. | Creación con un solo participante devolvió `400`; la conversación válida devolvió `201`. | ✅ |
| Aislamiento de conversaciones | Cada usuario solo lista las suyas. | Cada cuenta recibió únicamente sus conversaciones. | ✅ |
| Mensajes REST | `201`, recortar el texto y tomar `senderId` del JWT. | El mensaje se guardó con el emisor autenticado; el texto se recortó. | ✅ |
| Mensaje vacío o largo | `400` sin insertar. | Contenido vacío o mayor a 4000 caracteres fue rechazado. | ✅ |
| Usuario ajeno | `403` al leer y escribir por REST; rechazo por Socket.IO. | Lectura y escritura devolvieron `403`; el evento respondió `{ ok: false }`. | ✅ |
| Socket.IO autenticado | Rechazar conexiones sin token o con token inválido. | Ambas conexiones fueron rechazadas. | ✅ |
| Envío bidireccional | Emisor y receptor reciben `message:new`. | Ambos recibieron el mismo `id`. | ✅ |
| Socket.IO + REST | Un `POST` REST emite `message:new` a los conectados. | El socket del otro usuario recibió el mensaje sin recargar. | ✅ |
| Evento de usuario ajeno | Rechazar y no insertar. | `message:send` devolvió `{ ok: false }` y no se insertó. | ✅ |
| Persistencia y reconexión | Recuperar por REST los mensajes enviados durante una desconexión. | El historial recuperó el mensaje al reconectar. | ✅ |
| Paginación | Páginas cronológicas sin repetir IDs. | Dos páginas de 2 mensajes, sin IDs repetidos. | ✅ |
| Cursor inválido | `400` si el cursor es de otra conversación. | La API devolvió `400`. | ✅ |

## 4. Evidencias de ejecución

### 4.1 Verificación automatizada

Salida de `bun scripts/verify.js`:

```text
PASS  Registro devuelve 201 con user y token
PASS  Correo duplicado devuelve 409 sin crear usuario
PASS  Contraseña incorrecta devuelve 401
PASS  Login correcto devuelve 200 con token
PASS  Token ausente o inválido devuelve 401
PASS  GET /users excluye al usuario autenticado y no expone contraseñas
PASS  Conversación con un solo participante devuelve 400
PASS  Crear conversación devuelve 201, deduplica participantes e incluye al creador
PASS  Cada usuario solo lista sus conversaciones
PASS  POST de mensaje devuelve 201, recorta el texto y toma senderId del token
PASS  Mensaje vacío o demasiado largo devuelve 400
PASS  Usuario ajeno recibe 403 al leer y al escribir
PASS  Socket.IO rechaza conexiones sin token o con token inválido
PASS  Ambos participantes conectan por Socket.IO
PASS  message:send guarda el mensaje y confirma con ok
PASS  message:new llega al emisor y al receptor
PASS  El envío por REST emite message:new a los conectados
PASS  Evento de usuario ajeno se rechaza y no inserta
PASS  Mensaje enviado durante una desconexión se recupera por REST
PASS  Paginación devuelve páginas cronológicas sin repetir IDs
PASS  Cursor de otra conversación devuelve 400

Resultado: 21 pruebas correctas, 0 fallidas
```

El log completo está en [`evidencias/backend/verify.log`](evidencias/backend/verify.log).

### 4.2 Verificación de tipos

```text
✓ No type errors in 24 files [233.74ms]
```

El log está en [`evidencias/backend/check.log`](evidencias/backend/check.log).

### 4.3 Servicio y base de datos

`GET /api/health`:

```json
{
  "status": "ok"
}
```

Evidencia: [`evidencias/backend/health.json`](evidencias/backend/health.json).

Contenedor de PostgreSQL:

```text
NAME                      IMAGE         COMMAND                  SERVICE    STATUS                    PORTS
chat-backend-postgres-1   postgres:17   "docker-entrypoint.s…"   postgres   Up 34 minutes (healthy)   0.0.0.0:5433->5432/tcp
```

Evidencia: [`evidencias/backend/docker-compose-ps.log`](evidencias/backend/docker-compose-ps.log).

Estado de las migraciones:

```text
Datasource "db": PostgreSQL database "chat_db", schema "public" at "localhost:5433"

1 migration found in prisma/migrations

Database schema is up to date!
```

Evidencias: [`evidencias/backend/prisma-migrate-status.log`](evidencias/backend/prisma-migrate-status.log) y [`evidencias/backend/prisma-validate.log`](evidencias/backend/prisma-validate.log).

### 4.4 Evidencia de integración con el frontend

- [Dos ventanas conversando](evidencias/frontend/14-dos-ventanas-conversando.png): los mensajes viajan por Socket.IO y se muestran sin recargar.
- [Historial recuperado](evidencias/frontend/07-historial-recuperado.png): persistencia en PostgreSQL tras recargar.
- [Reconexión](evidencias/frontend/10-ana-reconectada.png): recuperación por REST de un mensaje enviado durante una desconexión.
- [HTTP 403 con cuenta ajena](evidencias/frontend/13-acceso-ajeno-403.png): lectura y escritura rechazadas, sin insertar mensajes.

## 5. Endpoints principales

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Registrar usuario y devolver JWT. |
| `POST` | `/api/auth/login` | Iniciar sesión y devolver JWT. |
| `GET` | `/api/users` | Listar usuarios disponibles. |
| `GET` | `/api/conversations` | Listar las conversaciones del usuario. |
| `POST` | `/api/conversations` | Crear una conversación con participantes. |
| `GET` | `/api/conversations/:id/messages` | Historial paginado (`limit`, `before`). |
| `POST` | `/api/conversations/:id/messages` | Enviar un mensaje por REST. |
| `GET` | `/api/health` | Comprobar el servicio y la base de datos. |

## 6. Cómo ejecutar

```bash
cd chat-backend
docker compose up -d
bun install
bun run db:generate
bun run db:migrate --name init   # solo si la base está nueva
bun run dev
```

Comprobar el servicio en [http://localhost:3000/api/health](http://localhost:3000/api/health).

El archivo `.env` no se versiona. La plantilla disponible es `.env.example`.

## 7. Conclusión

El backend cumple el recorrido completo de un mensaje: el cliente se autentica con JWT, la solicitud REST o el evento Socket.IO llega al controlador, el servicio verifica la pertenencia, Prisma persiste el mensaje en PostgreSQL y los participantes conectados reciben `message:new` en sus salas de usuario. Las 21 pruebas cubren autenticación, permisos, persistencia, paginación, tiempo real y recuperación tras una desconexión.

El informe detallado con las respuestas a las preguntas de análisis está en [`chat-backend/INFORME.md`](../chat-backend/INFORME.md).
