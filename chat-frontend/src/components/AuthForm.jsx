import { useState } from "react";
import { api } from "../services/api.js";

export default function AuthForm({ onSession }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const path = register ? "/auth/register" : "/auth/login";
      onSession(await api(path, { method: "POST", body: data }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="mb-4 text-2xl font-bold">
        {register ? "Crear cuenta" : "Iniciar sesión"}
      </h1>
      <form className="grid gap-3" onSubmit={submit}>
        {register && (
          <label className="grid gap-1 text-sm font-medium">
            Nombre
            <input
              className="rounded-lg border border-slate-300 px-3 py-2"
              name="name"
              required
              minLength={2}
            />
          </label>
        )}
        <label className="grid gap-1 text-sm font-medium">
          Correo
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            name="email"
            type="email"
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Contraseña
          <input
            className="rounded-lg border border-slate-300 px-3 py-2"
            name="password"
            type="password"
            required
            minLength={8}
          />
        </label>
        <button
          className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
          disabled={busy}
        >
          {busy ? "Enviando…" : "Continuar"}
        </button>
      </form>
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <button
        className="mt-4 text-sm font-medium text-indigo-700"
        type="button"
        disabled={busy}
        onClick={() => {
          setRegister(!register);
          setError("");
        }}
      >
        {register ? "Ya tengo cuenta" : "Crear una cuenta"}
      </button>
    </section>
  );
}
