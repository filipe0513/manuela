"use client";

import { useActionState } from "react";
import { entrar, type EstadoEntrada } from "@/app/actions";
import { Bolota, Cogumelo, Ramo } from "./Ilustracoes";

export function Entrada() {
  const [estado, acao, enviando] = useActionState<EstadoEntrada, FormData>(entrar, { erro: null });

  return (
    <main className="entrada">
      <Ramo className="d-ramo-esq" />
      <Cogumelo className="d-cogu-dir" />
      <Bolota className="d-bolota" />
      <h1 className="entrada__selo">Manuela</h1>
      <p className="entrada__dica">
        Painho resolveu colocar meus melhores momentos aqui e a senha é meu aniversário.
      </p>

      <form action={acao} className="entrada__form">
        <label htmlFor="senha" className="visualmente-oculto">
          Senha (dia e mês)
        </label>
        <input
          id="senha"
          name="senha"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          placeholder="dd/mm"
          required
          aria-invalid={estado.erro ? true : undefined}
          aria-describedby={estado.erro ? "erro-senha" : undefined}
        />
        <button type="submit" disabled={enviando}>
          {enviando ? "Conferindo…" : "Entrar"}
        </button>
      </form>

      {estado.erro && (
        <p id="erro-senha" role="alert" className="entrada__erro">
          {estado.erro}
        </p>
      )}
    </main>
  );
}
