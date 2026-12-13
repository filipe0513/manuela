"use client";

/* eslint-disable @next/next/no-img-element -- rota protegida por senha, não passa pelo otimizador */
import { useEffect, useRef, useState } from "react";

/** A foto de uma polaroid: um toque abre em tela cheia, outro fecha. */
export function FotoAmpliavel({ src, inteira, alt }: { src: string; inteira: string; alt: string }) {
  const [aberta, setAberta] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (aberta) dialogo.current?.showModal();
  }, [aberta]);

  return (
    <>
      <button type="button" className="polaroid__ampliar" aria-label={`Ampliar: ${alt}`} onClick={() => setAberta(true)}>
        <img src={src} alt={alt} loading="lazy" decoding="async" />
      </button>
      {aberta && (
        <dialog
          ref={dialogo}
          className="ampliada"
          aria-label={alt}
          onClose={() => setAberta(false)}
          // Dentro do visualizador de grupo, o toque e as setas não podem chegar nele.
          onClick={(e) => {
            e.stopPropagation();
            dialogo.current?.close();
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {/* A que já está carregada fica por baixo enquanto a inteira chega. */}
          {src !== inteira && <img src={src} alt="" />}
          <img src={inteira} alt={alt} />
          <button type="button" className="visualizador__fechar ampliada__fechar" aria-label="Fechar">
            ✕
          </button>
        </dialog>
      )}
    </>
  );
}
