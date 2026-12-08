export default function MessageList({ messages, userId, loading }) {
  return (
    <>
      {loading && (
        <p className="text-sm text-slate-600" role="status">
          Cargando historial…
        </p>
      )}
      {!loading && messages.length === 0 && (
        <p className="my-3 text-sm text-slate-600">
          Todavía no hay mensajes.
        </p>
      )}
      <ol
        className="my-3 flex max-h-96 flex-col gap-2 overflow-y-auto"
        aria-label="Historial de mensajes"
      >
        {messages.map((message) => (
          <li
            key={message.id}
            className={
              message.senderId === userId
                ? "max-w-[85%] self-end break-words rounded-xl bg-indigo-100 p-3"
                : "max-w-[85%] self-start break-words rounded-xl bg-slate-100 p-3"
            }
          >
            <strong className="text-sm">
              {message.sender?.name || "Usuario"}
            </strong>
            <p>{message.content}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
