"use client";

import { useRef, useState } from "react";
import type { Grupo } from "@/content/tipos";
import { Polaroid } from "./Polaroid";

/**
 * Um grupo de momentos no mês: uma pilha de polaroids com o título e o total.
 * Ao tocar, abre um visualizador em tela cheia, uma polaroid por vez, com swipe.
 */
export function GrupoFotos({ grupo, lado }: { grupo: Grupo; lado: "esq" | "dir" }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const trilha = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  const total = grupo.momentos.length;
  const [capa] = grupo.momentos;
  if (!capa) return null;

  function abrir() {
    setAtual(0);
    dialogo.current?.showModal();
    trilha.current?.scrollTo({ left: 0, behavior: "instant" });
  }

  function irPara(indice: number) {
    const el = trilha.current;
    if (!el) return;
    const alvo = Math.min(Math.max(indice, 0), total - 1);
    el.scrollTo({ left: alvo * el.clientWidth, behavior: "smooth" });
  }

  function aoRolar() {
    const el = trilha.current;
    if (el) setAtual(Math.round(el.scrollLeft / el.clientWidth));
  }

  function aoTeclar(evento: React.KeyboardEvent) {
    if (evento.key === "ArrowRight") irPara(atual + 1);
    else if (evento.key === "ArrowLeft") irPara(atual - 1);
  }

  return (
    <div className="grupo" data-reveal>
      <button
        type="button"
        className="grupo__abrir"
        data-pilha={Math.min(total, 3)}
        aria-label={`${grupo.titulo}: ver ${total === 1 ? "o momento" : `os ${total} momentos`}`}
        onClick={abrir}
      >
        <span className="grupo__pilha">
          <Polaroid momento={capa} lado={lado} />
          {total > 1 && <span className="grupo__selo">+{total - 1}</span>}
        </span>
        <span className="grupo__titulo">{grupo.titulo}</span>
        {total > 1 && <span className="grupo__contagem">{total} fotos · toque para ver</span>}
      </button>

      <dialog
        ref={dialogo}
        className="visualizador"
        aria-label={grupo.titulo}
        onKeyDown={aoTeclar}
        onClick={(e) => {
          const alvo = e.target as HTMLElement;
          if (alvo === dialogo.current || alvo.classList.contains("visualizador__slide")) dialogo.current?.close();
        }}
      >
        <header className="visualizador__topo">
          <p className="visualizador__titulo">{grupo.titulo}</p>
          <p className="visualizador__contador" aria-live="polite">
            {atual + 1} / {total}
          </p>
          <button type="button" className="visualizador__fechar" aria-label="Fechar" onClick={() => dialogo.current?.close()}>
            ✕
          </button>
        </header>

        <div ref={trilha} className="visualizador__trilha" onScroll={aoRolar}>
          {grupo.momentos.map((momento, i) => (
            <div key={momento.id} className="visualizador__slide" aria-hidden={i !== atual || undefined}>
              <Polaroid momento={momento} lado="esq" className="polaroid--visualizador" grande ampliavel />
            </div>
          ))}
        </div>

        {total > 1 && (
          <>
            <button type="button" className="visualizador__seta visualizador__seta--esq" aria-label="Anterior" disabled={atual === 0} onClick={() => irPara(atual - 1)}>
              ‹
            </button>
            <button type="button" className="visualizador__seta visualizador__seta--dir" aria-label="Próxima" disabled={atual === total - 1} onClick={() => irPara(atual + 1)}>
              ›
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
