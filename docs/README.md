# Documentación de la entrega

Esta carpeta reúne los informes y las evidencias de la práctica de chat en tiempo real.

## Informes

- [Informe del backend](INFORME_BACKEND.md): arquitectura MVC, API REST, Socket.IO, Prisma/PostgreSQL, matriz de pruebas y logs de verificación.
- [Informe del frontend](INFORME_FRONTEND.md): componentes React, flujo REST/Socket.IO, matriz E2E, capturas de las dos ventanas, persistencia, reconexión, HTTP 403 y diseño adaptable.

## Resultados principales

| Área | Verificación | Resultado |
| --- | --- | --- |
| Backend | `bun scripts/verify.js` | 21/21 pruebas correctas |
| Backend | `bun check` | Sin errores de tipos en 24 archivos |
| Backend | `GET /api/health` | `{"status":"ok"}` |
| Backend | `prisma migrate status` | 1 migración; esquema actualizado |
| Frontend | Matriz E2E con dos cuentas + cuenta ajena | 16/16 pruebas correctas |
| Frontend | `bun --bun run build` | Compilación correcta |
| Frontend | `bun run lint` | 0 errores (2 advertencias informativas) |

## Evidencias

- `evidencias/backend/`: salida de `verify.js`, verificación de tipos, salud del servicio y estado de PostgreSQL.
- `evidencias/frontend/`: capturas de pantalla, resultados E2E, respuesta REST y evidencia del HTTP 403.

Las capturas y los logs se generaron durante la ejecución del **8 de diciembre de 2026**. No se incluyen tokens JWT, contraseñas ni el contenido de `.env`.
