# Informe — Backend de chat en tiempo real con arquitectura MVC

**Proyecto:** `chat-backend`
**Stack:** Bun 1.4.4 · Express 5.3.0 · Socket.IO 4.8.4 · Prisma 7.10.1 · PostgreSQL 17 · Zod 4

## 1. Resumen

Se implementó el backend completo del laboratorio: autenticación con JWT, gestión de usuarios y conversaciones, persistencia de mensajes con Prisma/PostgreSQL, historial paginado y comunicación en tiempo real con Socket.IO. La verificación automatizada (`bun scripts/verify.js`) ejecutó 21 comprobaciones y todas finalizaron correctamente.

## 2. Matriz de pruebas

| Prueba | Resultado esperado | Resultado real | Estado |
| --- | --- | --- | --- |
| Registro y login | 201 en registro y 200 en login. | Registro 201 con `user` + `token`; login 200 con token nuevo. | ✅ |
| Correo duplicado | 409 sin crear otro usuario. | Segundo registro del mismo correo devolvió 409. | ✅ |
| Token ausente o inválido | 401 en REST y rechazo de conexión Socket.IO. | REST devolvió 401; Socket.IO rechazó con «Autenticación requerida» / «Token inválido o expirado». | ✅ |
| Mensaje vacío | Rechazo sin insertar un registro. | Contenido `"   "` devolvió 400 y no se guardó. | ✅ |
| Envío bidireccional | Ambos clientes reciben los mensajes. | Emisor y receptor recibieron `message:new` con el mismo `id`. | ✅ |
| Envío desde REST | El cliente conectado recibe `message:new`. | El socket de Ana recibió el mensaje creado por `POST` sin recargar. | ✅ |
| Usuario ajeno | 403 en REST; rechazo por evento y sin inserción. | Lectura y escritura REST devolvieron 403; `message:send` respondió `{ ok: false }` y no insertó. | ✅ |
| Persistencia | El historial conserva mensajes tras reiniciar el backend. | Tras detener y reiniciar el servidor, `GET` del historial devolvió los 8 mensajes guardados. | ✅ |
| Paginación | Con `limit=2` se recupera la página anterior sin repetir IDs. | Dos páginas consecutivas devolvieron 2 mensajes cada una, en orden cronológico y sin IDs repetidos. | ✅ |
| Desconexión | El mensaje pendiente aparece en el historial REST. | Ana desconectada no recibió el evento; al reconectar, el mensaje apareció en el historial. | ✅ |

## 3. Evidencias de ejecución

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

Comprobación de persistencia:

```text
Persistencia tras reinicio: 8 mensajes recuperados
Ana: Mensaje adicional 2
Ana: Mensaje adicional 3
Ana: Mensaje adicional 4
```

Comprobación de tipos:

```text
✓ No type errors in 24 files
```

No se incluyen tokens, contraseñas ni el contenido de `.env` en este informe.

## 4. Respuestas a las preguntas de análisis

1. **¿Qué operaciones resolviste con REST y cuáles con Socket.IO?**
   REST se usa para registro, login, consulta de usuarios, creación y listado de conversaciones, historial paginado y envío de mensajes. Socket.IO se usa para mantener la conexión autenticada del cliente y entregar los mensajes en tiempo real (`message:new`), además de permitir el envío por `message:send`.

2. **¿Por qué se guarda el mensaje antes de emitir el evento?**
   Porque la base de datos es la fuente de verdad. Si se emitiera primero y fallara el guardado, los clientes mostrarían un mensaje inexistente. Guardar primero garantiza que el `id` y la fecha entregados correspondan a un registro persistido y recuperable por REST.

3. **¿Por qué `senderId` debe obtenerse del JWT y no del cuerpo del mensaje?**
   Para evitar suplantación de identidad. El cuerpo de una solicitud puede modificarse libremente; el JWT firmado identifica al usuario autenticado. En la implementación, cualquier `senderId` enviado por el cliente se descarta y el servicio usa el `sub` del token.

4. **¿Qué impide que un tercer usuario lea una conversación ajena?**
   La comprobación `requireMembership(userId, conversationId)` contra la tabla `ConversationMember`, utilizada tanto en REST como en Socket.IO. Si no existe la fila de pertenencia, se responde 403 y no se consulta ni inserta nada en los mensajes.

5. **¿Qué ocurre si el mensaje se guarda, pero el emisor no recibe la confirmación?**
   El mensaje permanece guardado. El cliente recibe un error/timeout y no debe reenviar automáticamente para evitar duplicados; debe consultar el historial REST y combinar por `id`. El servidor ya emitió `message:new` a los participantes conectados.

6. **¿Cómo recuperarías los mensajes que llegaron durante una desconexión?**
   Al reconectar, el cliente vuelve a consultar `GET /api/conversations/:id/messages` y combina los mensajes por `id`. Socket.IO no garantiza la recuperación de eventos perdidos; el historial REST es la fuente de recuperación, tal como se comprobó en la prueba de desconexión.

## 5. Conclusión

El backend cumple el recorrido completo de un mensaje: el cliente se autentica con JWT, la solicitud REST o el evento Socket.IO llega al controlador, el servicio verifica la pertenencia, Prisma persiste el mensaje en PostgreSQL y los participantes conectados reciben `message:new` en sus salas de usuario. Las pruebas cubren además los casos de error y seguridad exigidos por el laboratorio.

## 6. Evidencias de la ejecución final

El 8 de diciembre de 2026 se volvió a ejecutar la verificación completa: **21/21 pruebas correctas** y `bun check` sin errores. Los logs actualizados están en:

- [`../docs/evidencias/backend/verify.log`](../docs/evidencias/backend/verify.log)
- [`../docs/evidencias/backend/check.log`](../docs/evidencias/backend/check.log)
- [`../docs/evidencias/backend/health.json`](../docs/evidencias/backend/health.json)
- [`../docs/evidencias/backend/docker-compose-ps.log`](../docs/evidencias/backend/docker-compose-ps.log)

El informe resumido de la entrega, con la integración del frontend, está en [`../docs/INFORME_BACKEND.md`](../docs/INFORME_BACKEND.md).
