# Informe del frontend — Chat en tiempo real

**Proyecto:** `chat-frontend`  
**Stack:** React 19.3.1 · Vite 8.4.2 · Tailwind CSS 4.3.5 · Socket.IO Client 4.8.4  
**Backend:** `http://localhost:3000` (API REST + Socket.IO)  
**Fecha de ejecución:** 8 de diciembre de 2026  
**Autor:** Isaac Alberca

## 1. Resumen

Se implementó el cliente web del chat con React y Vite. La aplicación permite registrarse, iniciar y cerrar sesión, listar usuarios, crear conversaciones, consultar el historial y enviar o recibir mensajes sin recargar la página mediante Socket.IO.

La validación funcional se realizó con un script E2E sobre Brave, usando dos cuentas (`Ana Demo` y `Luis Demo`) y una tercera cuenta (`Tercero Demo`) para comprobar los permisos. Se ejecutaron **16 comprobaciones y todas finalizaron correctamente**. Además, la compilación de producción y la verificación de tipos del backend finalizaron sin errores.

## 2. Funcionalidad implementada

- Formulario de registro e inicio de sesión; la sesión se conserva en `sessionStorage` por pestaña.
- Cierre de sesión y renovación del token mediante un nuevo login.
- Lista de usuarios disponibles y creación de conversaciones con otro participante.
- Lista de conversaciones del usuario autenticado y actualización manual de la lista.
- Historial de mensajes cargado por REST (`GET /api/conversations/:id/messages?limit=30`).
- Envío por Socket.IO (`message:send`) con confirmación del servidor.
- Recepción en tiempo real (`message:new`) y combinación por `id` para evitar duplicados.
- Indicador visual del estado de la conexión (`Chat conectado` / `Chat desconectado`).
- Recuperación del historial al recargar o al reconectar.
- Diseño adaptable: en pantallas pequeñas los paneles se apilan verticalmente.
- Validación local: el botón **Enviar** permanece desactivado si el mensaje está vacío o solo tiene espacios.

## 3. Matriz de pruebas

Las pruebas se ejecutaron con el backend y PostgreSQL activos. La conversación utilizada fue **Ana Demo y Luis Demo**.

| # | Prueba | Acción realizada | Resultado real | Estado |
| --- | --- | --- | --- | --- |
| 1 | Registro de Ana | Completar el formulario **Crear cuenta** y continuar. | Usuario creado y sesión iniciada como `Ana Demo`. | ✅ |
| 2 | Cierre e inicio de sesión | Cerrar sesión, volver a ingresar con las mismas credenciales. | La cabecera muestra `Ana Demo` y el estado `Chat conectado`. | ✅ |
| 3 | Registro de Luis | Registrar una segunda cuenta en otra ventana. | Usuario creado y sesión iniciada como `Luis Demo`. | ✅ |
| 4 | Creación de conversación | Ana selecciona a Luis y pulsa **Crear conversación**. | Se crea `Ana Demo y Luis Demo` y aparece en ambas listas tras actualizar. | ✅ |
| 5 | Ana envía | Ana escribe `Hola Luis, ¿cómo estás?` y pulsa **Enviar**. | El mensaje aparece en la ventana de Luis sin recargar. | ✅ |
| 6 | Luis responde | Luis escribe `Hola Ana, todo bien. ¿Y tú?` y pulsa **Enviar**. | El mensaje aparece en la ventana de Ana sin recargar. | ✅ |
| 7 | Sin duplicados | Contar cada mensaje en ambos clientes. | Cada mensaje aparece exactamente una vez. | ✅ |
| 8 | Persistencia | Recargar ambas ventanas y abrir la conversación. | Los dos mensajes se recuperan desde PostgreSQL. | ✅ |
| 9 | Entrada vacía | Escribir solo espacios en el campo **Mensaje**. | El botón **Enviar** permanece desactivado. | ✅ |
| 10 | Desconexión | Poner a Ana sin conexión desde el navegador. | El indicador cambia a `Chat desconectado`. | ✅ |
| 11 | Mensaje durante la desconexión | Luis envía un mensaje mientras Ana está desconectada. | Luis lo guarda; Ana no lo recibe en vivo. | ✅ |
| 12 | Reconexión | Volver a conectar a Ana. | El mensaje aparece por REST, una sola vez, y el indicador vuelve a `Chat conectado`. | ✅ |
| 13 | REST + Socket.IO | Enviar un mensaje por REST mientras ambos están conectados. | La API responde `201`; ambos navegadores reciben `message:new` sin recargar. | ✅ |
| 14 | Registro de la tercera cuenta | Registrar `Tercero Demo` en una tercera sesión. | La cuenta se crea y queda autenticada. | ✅ |
| 15 | Acceso ajeno | Consultar y enviar con el JWT de un tercero ajeno a la conversación. | `GET 403` y `POST 403`; el historial pasa de 4 a 4 mensajes. | ✅ |
| 16 | Diseño adaptable | Reducir la ventana a 390 × 844 px. | Paneles apilados, sin desbordamiento horizontal. | ✅ |
| 17 | Compilación | Ejecutar `bun --bun run build`. | `vite v8.4.2`, 53 módulos transformados, salida en `dist/`. | ✅ |
| 18 | Lint | Ejecutar `bun run lint`. | 0 errores y 2 advertencias informativas de React Compiler. | ✅ |

> Resultado E2E: **16 pruebas correctas, 0 fallidas** (filas 1 a 16). Las filas 17 y 18 son verificaciones adicionales de compilación y análisis estático. El detalle legible por máquina está en [`evidencias/frontend/resultados-e2e.json`](evidencias/frontend/resultados-e2e.json).

## 4. Evidencias

### 4.1 Dos ventanas conversando

Captura comparativa de las dos sesiones después del envío bidireccional. Cada mensaje aparece una sola vez.

![Ana y Luis conversando en dos ventanas](evidencias/frontend/14-dos-ventanas-conversando.png)

### 4.2 Persistencia tras recargar

Después de recargar la ventana de Ana y abrir nuevamente la conversación, el historial se recupera desde PostgreSQL.

![Historial recuperado tras la recarga](evidencias/frontend/07-historial-recuperado.png)

### 4.3 Reconexión

Ana se desconectó, Luis envió un mensaje y, al reconectar, Ana recuperó el mensaje por REST sin duplicarlo.

![Ana reconectada con el mensaje recuperado](evidencias/frontend/10-ana-reconectada.png)

### 4.4 Cruce REST y Socket.IO

El mensaje marcado como enviado por REST apareció en la ventana de Luis sin recargar la página, gracias al evento `message:new`.

![Mensaje REST recibido por Socket.IO](evidencias/frontend/11-mensaje-por-rest.png)

### 4.5 Control de acceso con una cuenta ajena

La tercera cuenta recibió `HTTP 403` en la lectura y en la escritura. El número de mensajes no cambió. El token JWT no se muestra en la evidencia.

![Evidencia de HTTP 403 con una cuenta ajena](evidencias/frontend/13-acceso-ajeno-403.png)

La respuesta completa, sin tokens, está en [`evidencias/frontend/acceso-ajeno-403.json`](evidencias/frontend/acceso-ajeno-403.json). La respuesta del envío REST está en [`evidencias/frontend/rest-response.json`](evidencias/frontend/rest-response.json).

### 4.6 Diseño adaptable

Vista de Luis a 390 × 844 px. Los paneles se apilan y los controles siguen visibles.

![Vista adaptable a 390 px](evidencias/frontend/12-diseno-adaptable.png)

### 4.7 Registro

Formulario de creación de cuenta completado antes de enviar.

![Formulario de registro](evidencias/frontend/01-registro-ana.png)

## 5. Compilación y lint

Salida de `bun --bun run build`:

```text
$ vite build
vite v8.4.2 building client environment for production...
✓ 53 modules transformed.
dist/index.html                   0.46 kB │ gzip:  0.30 kB
dist/assets/index-m8M0doSQ.css   12.12 kB │ gzip:  3.29 kB
dist/assets/index-Bj3-nbXl.js   270.15 kB │ gzip: 84.53 kB
✓ built in 578ms
```

El log completo está en [`evidencias/frontend/build.log`](evidencias/frontend/build.log).

Lint:

```text
Found 2 warnings and 0 errors.
Finished in 62ms on 11 files with 104 rules using 8 threads.
```

Las dos advertencias son de la regla informativa `react(set-state-in-effect)` de React Compiler. No son errores y no afectan la compilación ni el funcionamiento. El log completo está en [`evidencias/frontend/lint.log`](evidencias/frontend/lint.log).

Durante la prueba de desconexión, el navegador registró dos errores esperados `ERR_INTERNET_DISCONNECTED`; no hubo errores de ejecución de React.

## 6. Cómo se evita que un mensaje aparezca dos veces

`mergeMessages` recibe los mensajes que llegan por REST y por Socket.IO, los agrupa en un `Map` usando `message.id` como clave y luego los ordena por `createdAt` y `id`. De esta forma, la confirmación del emisor y el evento `message:new` se combinan en un único registro. La prueba 6 confirmó que cada mensaje aparece exactamente una vez en ambos clientes.

## 7. Flujo de datos

- **REST:** registro, login, listado de usuarios, creación y listado de conversaciones, historial y envío por `POST /api/conversations/:id/messages`.
- **Socket.IO:** conexión autenticada con `auth.token`, evento `message:new` para los participantes y evento `message:send` para enviar desde el cliente.
- **Reconexión:** cuando `useChatSocket` detecta una nueva conexión, `Chat` vuelve a consultar el historial por REST y lo combina por `id`.
- **Sesión:** `App` guarda `{ user, token }` en `sessionStorage`; al cerrar sesión elimina ese registro. Cada pestaña mantiene su propia sesión.

## 8. Cómo ejecutar

```bash
cd chat-frontend
bun install
# Crear .env.local con: VITE_BACKEND_URL=http://localhost:3000
bun --bun run dev --host localhost --port 5173 --strictPort
```

Abrir [http://localhost:5173](http://localhost:5173). El backend debe estar activo y su `CLIENT_ORIGIN` debe ser `http://localhost:5173`.

## 9. Conclusión

El frontend cumple el flujo completo del taller: autenticación, conversaciones, historial persistente, mensajes en tiempo real, recuperación tras reconexión y control de acceso. Las pruebas E2E, la compilación y la verificación de tipos del backend respaldan el funcionamiento del cliente y su integración con la API y Socket.IO.
