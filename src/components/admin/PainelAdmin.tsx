"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { apagarMomento, moverMomento, sairAdmin } from "@/app/admin/actions";
import type { Momento } from "@/content/tipos";
import { Polaroid } from "../Polaroid";
import { FormMomento } from "./FormMomento";

type MesAdmin = { id: string; titulo: string; momentos: Momento[] };

/** "novo:<mes>" para o formulário de criar; o id do momento para editar. */
type Aberto = string | null;

export function PainelAdmin({ meses }: { meses: MesAdmin[] }) {
  const [aberto, setAberto] = useState<Aberto>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [paraApagar, setParaApagar] = useState<Momento | null>(null);
  // Abre o último mês com conteúdo (onde provavelmente vai o próximo momento).
  const mesInicial = [...meses].reverse().find((m) => m.momentos.length > 0)?.id ?? meses[0]?.id;

  function executar(acao: () => Promise<{ ok: boolean; erro?: string }>) {
    setErro(null);
    iniciar(async () => {
      try {
        const r = await acao();
        if (!r.ok) setErro(r.erro ?? "Algo deu errado.");
      } catch {
        setErro("Algo deu errado. Recarregue a página.");
      }
    });
  }

  function confirmarApagar() {
    if (!paraApagar) return;
    const id = paraApagar.id;
    setParaApagar(null);
    executar(() => apagarMomento(id));
  }

  return (
    <main className="admin" aria-busy={ocupado || undefined}>
      <header className="admin__topo">
        <h1 className="admin__titulo">História</h1>
        <Link href="/" className="admin__link">
          ver site
        </Link>
        <button type="button" className="botao botao--leve" onClick={() => iniciar(() => sairAdmin())}>
          Sair
        </button>
      </header>

      {erro && (
        <p role="alert" className="admin__erro admin__erro--fixo">
          {erro}
        </p>
      )}

      {meses.map((mes) => (
        <details key={mes.id} className="admin-mes" open={mes.id === mesInicial}>
          <summary>
            <span className="admin-mes__titulo">{mes.titulo}</span>
            <span className="admin-mes__contagem">
              {mes.momentos.length} {mes.momentos.length === 1 ? "momento" : "momentos"}
            </span>
          </summary>

          <ol className="admin-mes__lista">
            {mes.momentos.map((momento, i) => {
              const lado = i % 2 === 0 ? "esq" : "dir";
              return (
                <li key={momento.id} className="admin-momento">
                  {aberto === momento.id ? (
                    <FormMomento mes={mes} momento={momento} lado={lado} onFechar={() => setAberto(null)} />
                  ) : (
                    <>
                      <Polaroid momento={momento} lado={lado} className="polaroid--mini" />
                      <div className="admin-momento__acoes">
                        <button
                          type="button"
                          aria-label="Subir"
                          disabled={ocupado || i === 0}
                          onClick={() => executar(() => moverMomento(momento.id, "cima"))}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          aria-label="Descer"
                          disabled={ocupado || i === mes.momentos.length - 1}
                          onClick={() => executar(() => moverMomento(momento.id, "baixo"))}
                        >
                          ↓
                        </button>
                        <button type="button" disabled={ocupado} onClick={() => setAberto(momento.id)}>
                          Editar
                        </button>
                        <button
                          type="button"
                          className="admin-momento__apagar"
                          disabled={ocupado}
                          onClick={() => setParaApagar(momento)}
                        >
                          Apagar
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ol>

          {aberto === `novo:${mes.id}` ? (
            <FormMomento
              mes={mes}
              lado={mes.momentos.length % 2 === 0 ? "esq" : "dir"}
              onFechar={() => setAberto(null)}
            />
          ) : (
            <button type="button" className="botao admin-mes__novo" onClick={() => setAberto(`novo:${mes.id}`)}>
              ＋ momento
            </button>
          )}
        </details>
      ))}

      {paraApagar && (
        <div className="admin-modal" onClick={() => setParaApagar(null)}>
          <div
            className="admin-modal__caixa"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-modal-titulo"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Escape" && setParaApagar(null)}
          >
            <h2 id="admin-modal-titulo">Apagar este momento?</h2>
            <p>
              {paraApagar.texto ? <strong>“{paraApagar.texto.length > 60 ? `${paraApagar.texto.slice(0, 60)}…` : paraApagar.texto}”</strong> : null}
              {paraApagar.texto ? " " : ""}A foto também é apagada e não dá para desfazer.
            </p>
            <div className="admin-modal__acoes">
              <button type="button" className="botao botao--leve" autoFocus onClick={() => setParaApagar(null)}>
                Cancelar
              </button>
              <button type="button" className="botao admin-modal__apagar" onClick={confirmarApagar}>
                Apagar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
