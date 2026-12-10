"use client";

import { useActionState } from "react";
import { entrarAdmin, type EstadoEntradaAdmin } from "@/app/admin/actions";

export function EntradaAdmin() {
  const [estado, acao, enviando] = useActionState<EstadoEntradaAdmin, FormData>(entrarAdmin, { erro: null });

  return (
    <main className="admin admin--entrada">
      <h1 className="admin__titulo">Painel</h1>
      <form action={acao} className="admin__entrar">
        <label htmlFor="senha-admin" className="visualmente-oculto">
          Senha do painel
        </label>
        <input
          id="senha-admin"
          name="senha"
          type="password"
          autoComplete="current-password"
          placeholder="senha do painel"
          required
          aria-invalid={estado.erro ? true : undefined}
        />
        <button type="submit" className="botao" disabled={enviando}>
          {enviando ? "Conferindo…" : "Entrar"}
        </button>
      </form>
      {estado.erro && (
        <p role="alert" className="admin__erro">
          {estado.erro}
        </p>
      )}
    </main>
  );
}
