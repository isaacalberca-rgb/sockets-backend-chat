# Chat Frontend — React + Vite + Tailwind CSS

Cliente web del backend de chat en tiempo real. Permite registrarse, iniciar sesión, crear conversaciones, consultar el historial y enviar/recibir mensajes sin recargar la página mediante Socket.IO.

## Requisitos

- Backend `chat-backend` completo y activo en `http://localhost:3000`
- Bun 1.4 o superior
- Dos perfiles del navegador o una ventana normal y una privada para probar con dos usuarios

## Variables de entorno

Crea `.env.local` (no se versiona) a partir de `.env.example`:

```dotenv
VITE_BACKEND_URL=http://localhost:3000
```

## Inicio

```bash
bun install
bun --bun run dev --host localhost --port 5173 --strictPort
```

Abre [http://localhost:5173](http://localhost:5173). El backend debe permitir ese origen en `CLIENT_ORIGIN`.

## Compilación

```bash
bun --bun run build
```

El resultado se genera en `dist/`.

## Estructura

```text
src/
├── components/
│   ├── AuthForm.jsx            # Registro e inicio de sesión
│   ├── Chat.jsx                # Estado y coordinación del chat
│   ├── ConnectionBadge.jsx     # Estado de la conexión Socket.IO
│   ├── ConversationSidebar.jsx # Usuarios y conversaciones
│   ├── MessageComposer.jsx     # Campo de texto y envío
│   └── MessageList.jsx         # Historial de mensajes
├── hooks/
│   └── useChatSocket.js        # Ciclo de vida de Socket.IO
├── services/
│   └── api.js                  # Solicitudes REST con Bearer token
├── App.jsx                     # Alterna acceso y chat
├── index.css                   # Importación de Tailwind CSS
└── main.jsx                    # Punto de entrada de Vite
```

## Flujo de datos

- `App` guarda la sesión en `sessionStorage` y alterna entre `AuthForm` y `Chat`.
- `Chat` carga usuarios, conversaciones e historial por REST y mantiene los mensajes agrupados por conversación.
- `useChatSocket` abre una conexión autenticada por sesión, reintenta automáticamente y entrega `message:new`.
- `mergeMessages` combina los mensajes por `id`, de modo que el evento y la confirmación del envío no generan duplicados.
- Los componentes hijos reciben datos por props y notifican acciones con funciones (`onSelect`, `onSend`, etc.).

## Pruebas sugeridas

1. Registrar dos cuentas en ventanas separadas.
2. Crear una conversación y abrirla en ambas ventanas.
3. Enviar mensajes en ambos sentidos y comprobar que aparecen una sola vez.
4. Recargar las ventanas y verificar que el historial persiste.
5. Desconectar una ventana, enviar desde la otra y reconectar para recuperar el mensaje por REST.
6. Enviar con Postman mientras la otra ventana está conectada y comprobar `message:new`.

## Informe y evidencias

El informe completo del frontend, con la matriz de 16 pruebas E2E y las capturas de las dos ventanas, la persistencia, la reconexión y el HTTP 403, está en [`../docs/INFORME_FRONTEND.md`](../docs/INFORME_FRONTEND.md).

Los logs y las imágenes están en [`../docs/evidencias/frontend/`](../docs/evidencias/frontend/).
