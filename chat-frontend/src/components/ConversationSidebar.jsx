export default function ConversationSidebar({
  users,
  conversations,
  selected,
  member,
  onMemberChange,
  onRefresh,
  onCreate,
  onSelect,
  creating,
  blocked = false,
}) {
  return (
    <aside className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="mb-3 text-lg font-semibold">Conversaciones</h2>
      <button
        className="text-sm font-medium text-indigo-700"
        type="button"
        onClick={onRefresh}
      >
        Actualizar lista
      </button>

      <form className="my-4 grid gap-2" onSubmit={onCreate}>
        <label className="grid gap-1 text-sm">
          Nuevo chat con
          <select
            className="w-full rounded-lg border border-slate-300 p-2"
            value={member}
            onChange={(event) => onMemberChange(event.target.value)}
            required
          >
            <option value="">Selecciona un usuario</option>
            {users.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="rounded-lg bg-indigo-600 p-2 text-sm font-semibold text-white disabled:opacity-50"
          disabled={creating || blocked || !member}
        >
          Crear conversación
        </button>
      </form>

      <nav className="grid gap-2" aria-label="Conversaciones">
        {conversations.map((chat) => (
          <button
            key={chat.id}
            type="button"
            aria-pressed={selected === chat.id}
            disabled={blocked}
            onClick={() => onSelect(chat.id)}
            className="break-words rounded-lg border border-slate-200 p-2 text-left text-sm aria-pressed:bg-indigo-100 disabled:opacity-50"
          >
            {chat.title || "Conversación sin título"}
          </button>
        ))}
      </nav>
    </aside>
  );
}
