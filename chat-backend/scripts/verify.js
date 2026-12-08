import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { io } from "socket.io-client";

const BASE = "http://localhost:3000";
const suffix = Date.now().toString(36);
const state = {};

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL  ${name}: ${error.message}`);
  }
}

async function request(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { status: response.status, data };
}

function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = io(BASE, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    const timer = setTimeout(() => {
      socket.close();
      reject(new Error("Timeout al conectar Socket.IO"));
    }, 5000);

    socket.once("connect", () => {
      clearTimeout(timer);
      resolve(socket);
    });

    socket.once("connect_error", (error) => {
      clearTimeout(timer);
      socket.close();
      reject(error);
    });
  });
}

function connectExpectingError(token) {
  return new Promise((resolve, reject) => {
    const socket = io(BASE, {
      auth: { token },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    const timer = setTimeout(() => {
      socket.close();
      reject(new Error("Timeout esperando el rechazo de Socket.IO"));
    }, 5000);

    socket.once("connect", () => {
      clearTimeout(timer);
      socket.close();
      reject(new Error("La conexión no fue rechazada"));
    });

    socket.once("connect_error", (error) => {
      clearTimeout(timer);
      socket.close();
      resolve(error.message);
    });
  });
}

function emitAck(socket, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit("message:send", payload, (error, result) => {
      if (error) reject(new Error("Sin confirmación del servidor"));
      else resolve(result);
    });
  });
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------- Registro y autenticación ----------
const junior = (
  await request("/auth/register", {
    method: "POST",
    body: {
      name: "Junior",
      email: `junior.${suffix}@example.com`,
      password: "Prueba12345",
    },
  })
).data;

const ana = (
  await request("/auth/register", {
    method: "POST",
    body: {
      name: "Ana",
      email: `ana.${suffix}@example.com`,
      password: "Prueba12345",
    },
  })
).data;

const luis = (
  await request("/auth/register", {
    method: "POST",
    body: {
      name: "Luis",
      email: `luis.${suffix}@example.com`,
      password: "Prueba12345",
    },
  })
).data;

check("Registro devuelve 201 con user y token", () => {
  assert.ok(junior?.user?.id && junior?.token);
  assert.ok(ana?.user?.id && ana?.token);
  assert.ok(luis?.user?.id && luis?.token);
  assert.equal(junior.user.password, undefined);
});

const duplicate = await request("/auth/register", {
  method: "POST",
  body: {
    name: "Junior",
    email: `junior.${suffix}@example.com`,
    password: "Prueba12345",
  },
});

const badLogin = await request("/auth/login", {
  method: "POST",
  body: { email: `junior.${suffix}@example.com`, password: "Incorrecta123" },
});

const goodLogin = await request("/auth/login", {
  method: "POST",
  body: { email: `junior.${suffix}@example.com`, password: "Prueba12345" },
});

const noToken = await request("/users");
const invalidToken = await request("/users", { token: "token-invalido" });

check("Correo duplicado devuelve 409 sin crear usuario", () => {
  assert.equal(duplicate.status, 409);
});
check("Contraseña incorrecta devuelve 401", () => {
  assert.equal(badLogin.status, 401);
});
check("Login correcto devuelve 200 con token", () => {
  assert.equal(goodLogin.status, 200);
  assert.ok(goodLogin.data?.token);
  assert.equal(goodLogin.data.user.password, undefined);
});
check("Token ausente o inválido devuelve 401", () => {
  assert.equal(noToken.status, 401);
  assert.equal(invalidToken.status, 401);
});

// ---------- Usuarios ----------
const users = await request("/users", { token: junior.token });

check("GET /users excluye al usuario autenticado y no expone contraseñas", () => {
  assert.equal(users.status, 200);
  const ids = users.data.map((user) => user.id);
  assert.ok(!ids.includes(junior.user.id));
  assert.ok(ids.includes(ana.user.id));
  assert.ok(users.data.every((user) => user.password === undefined));
});

// ---------- Conversaciones ----------
const selfConversation = await request("/conversations", {
  method: "POST",
  token: junior.token,
  body: { title: "Solo yo", memberIds: [] },
});

const conversationResponse = await request("/conversations", {
  method: "POST",
  token: junior.token,
  body: {
    title: "Chat de laboratorio",
    memberIds: [ana.user.id, ana.user.id],
  },
});
const conversation = conversationResponse.data;
state.conversationId = conversation?.id;

check("Conversación con un solo participante devuelve 400", () => {
  assert.equal(selfConversation.status, 400);
});

check("Crear conversación devuelve 201, deduplica participantes e incluye al creador", () => {
  assert.equal(conversationResponse.status, 201);
  assert.ok(conversation?.id);
  assert.equal(conversation.members.length, 2);
  assert.deepEqual(
    conversation.members.map((member) => member.userId).sort(),
    [junior.user.id, ana.user.id].sort(),
  );
});

const juniorConversations = await request("/conversations", {
  token: junior.token,
});
const luisConversations = await request("/conversations", {
  token: luis.token,
});

check("Cada usuario solo lista sus conversaciones", () => {
  assert.ok(
    juniorConversations.data.some((chat) => chat.id === conversation.id),
  );
  assert.ok(!luisConversations.data.some((chat) => chat.id === conversation.id));
});

// ---------- Mensajes REST ----------
const restMessage = await request(`/conversations/${conversation.id}/messages`, {
  method: "POST",
  token: junior.token,
  body: {
    content: "  Hola Ana, mensaje de prueba  ",
    senderId: luis.user.id,
  },
});

const emptyMessage = await request(
  `/conversations/${conversation.id}/messages`,
  {
    method: "POST",
    token: junior.token,
    body: { content: "   " },
  },
);

const longMessage = await request(`/conversations/${conversation.id}/messages`, {
  method: "POST",
  token: junior.token,
  body: { content: "x".repeat(4001) },
});

check("POST de mensaje devuelve 201, recorta el texto y toma senderId del token", () => {
  assert.equal(restMessage.status, 201);
  assert.equal(restMessage.data.content, "Hola Ana, mensaje de prueba");
  assert.equal(restMessage.data.sender.id, junior.user.id);
  assert.notEqual(restMessage.data.sender.id, luis.user.id);
});

check("Mensaje vacío o demasiado largo devuelve 400", () => {
  assert.equal(emptyMessage.status, 400);
  assert.equal(longMessage.status, 400);
});

const foreignRead = await request(
  `/conversations/${conversation.id}/messages`,
  { token: luis.token },
);
const foreignWrite = await request(
  `/conversations/${conversation.id}/messages`,
  {
    method: "POST",
    token: luis.token,
    body: { content: "Este mensaje no debe guardarse" },
  },
);

check("Usuario ajeno recibe 403 al leer y al escribir", () => {
  assert.equal(foreignRead.status, 403);
  assert.equal(foreignWrite.status, 403);
});

// ---------- Socket.IO ----------
const missingTokenError = await connectExpectingError(undefined);
const invalidTokenError = await connectExpectingError("token-invalido");

check("Socket.IO rechaza conexiones sin token o con token inválido", () => {
  assert.match(missingTokenError, /Autenticación requerida/);
  assert.match(invalidTokenError, /Token inválido o expirado/);
});

const anaSocket = await connect(ana.token);
const juniorSocket = await connect(junior.token);
const receivedByAna = [];
const receivedByJunior = [];
const socketEvents = [];
anaSocket.on("message:new", (message) => {
  receivedByAna.push(message);
  socketEvents.push(["ana", message.id]);
});
juniorSocket.on("message:new", (message) => {
  receivedByJunior.push(message);
  socketEvents.push(["junior", message.id]);
});

check("Ambos participantes conectan por Socket.IO", () => {
  assert.equal(anaSocket.connected, true);
  assert.equal(juniorSocket.connected, true);
});

const socketAck = await emitAck(juniorSocket, {
  conversationId: conversation.id,
  content: "Mensaje por socket",
  senderId: luis.user.id,
});
await pause(200);

check("message:send guarda el mensaje y confirma con ok", () => {
  assert.equal(socketAck.ok, true);
  assert.equal(socketAck.message.content, "Mensaje por socket");
  assert.equal(socketAck.message.sender.id, junior.user.id);
});

check("message:new llega al emisor y al receptor", () => {
  assert.ok(receivedByAna.some((message) => message.id === socketAck.message.id));
  assert.ok(
    receivedByJunior.some((message) => message.id === socketAck.message.id),
  );
});

const restBroadcast = await request(
  `/conversations/${conversation.id}/messages`,
  {
    method: "POST",
    token: junior.token,
    body: { content: "Mensaje desde REST" },
  },
);
await pause(300);

check("El envío por REST emite message:new a los conectados", () => {
  assert.equal(restBroadcast.status, 201);
  assert.ok(
    receivedByAna.some((message) => message.id === restBroadcast.data.id),
  );
});

// Usuario ajeno conectado intenta enviar.
const luisSocket = await connect(luis.token);
const foreignSocketAck = await emitAck(luisSocket, {
  conversationId: conversation.id,
  content: "No debe guardarse por socket",
});

check("Evento de usuario ajeno se rechaza y no inserta", async () => {
  assert.equal(foreignSocketAck.ok, false);
});

// Desconexión de Ana: Junior envía y Ana recupera por REST al reconectar.
anaSocket.disconnect();
await pause(100);
const duringDisconnect = await emitAck(juniorSocket, {
  conversationId: conversation.id,
  content: "Mensaje mientras Ana estaba desconectada",
});
await pause(200);
const anaReconnected = await connect(ana.token);
const recoveredHistory = await request(
  `/conversations/${conversation.id}/messages?limit=30`,
  { token: ana.token },
);
const anaReceivedWhileOffline = receivedByAna.some(
  (message) => message.id === duringDisconnect.message.id,
);

check("Mensaje enviado durante una desconexión se recupera por REST", () => {
  assert.equal(duringDisconnect.ok, true);
  assert.equal(anaReceivedWhileOffline, false);
  assert.ok(
    recoveredHistory.data.messages.some(
      (message) => message.id === duringDisconnect.message.id,
    ),
  );
});

// ---------- Paginación ----------
for (let index = 1; index <= 4; index += 1) {
  await request(`/conversations/${conversation.id}/messages`, {
    method: "POST",
    token: ana.token,
    body: { content: `Mensaje adicional ${index}` },
  });
}

const page1 = await request(
  `/conversations/${conversation.id}/messages?limit=2`,
  { token: junior.token },
);
const page2 = await request(
  `/conversations/${conversation.id}/messages?limit=2&before=${page1.data.nextCursor}`,
  { token: junior.token },
);

check("Paginación devuelve páginas cronológicas sin repetir IDs", () => {
  assert.equal(page1.status, 200);
  assert.equal(page1.data.messages.length, 2);
  assert.ok(page1.data.nextCursor);
  assert.equal(page2.status, 200);
  assert.equal(page2.data.messages.length, 2);

  const ids1 = page1.data.messages.map((message) => message.id);
  const ids2 = page2.data.messages.map((message) => message.id);
  assert.ok(ids1.every((id) => !ids2.includes(id)));

  const dates1 = page1.data.messages.map((message) =>
    Date.parse(message.createdAt),
  );
  assert.deepEqual(dates1, [...dates1].sort((a, b) => a - b));

  const lastOfPage1 = Date.parse(
    page1.data.messages[page1.data.messages.length - 1].createdAt,
  );
  const lastOfPage2 = Date.parse(
    page2.data.messages[page2.data.messages.length - 1].createdAt,
  );
  assert.ok(lastOfPage2 < lastOfPage1);
});

const secondConversation = await request("/conversations", {
  method: "POST",
  token: junior.token,
  body: { title: "Otra conversación", memberIds: [luis.user.id] },
});
const otherMessage = await request(
  `/conversations/${secondConversation.data.id}/messages`,
  {
    method: "POST",
    token: junior.token,
    body: { content: "Mensaje de otra conversación" },
  },
);
const wrongCursor = await request(
  `/conversations/${conversation.id}/messages?limit=2&before=${otherMessage.data.id}`,
  { token: junior.token },
);

check("Cursor de otra conversación devuelve 400", () => {
  assert.equal(wrongCursor.status, 400);
});

// ---------- Cierre ----------
anaReconnected.disconnect();
juniorSocket.disconnect();
luisSocket.disconnect();

writeFileSync(
  new URL("./.last-test.json", import.meta.url),
  JSON.stringify(
    {
      junior: { id: junior.user.id, token: junior.token },
      ana: { id: ana.user.id, token: ana.token },
      luis: { id: luis.user.id, token: luis.token },
      conversationId: conversation.id,
      secondConversationId: secondConversation.data.id,
    },
    null,
    2,
  ),
);

console.log(`\nResultado: ${passed} pruebas correctas, ${failed} fallidas`);
if (failed > 0) process.exit(1);
