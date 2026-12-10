"use client";

import { useEffect } from "react";

/**
 * Chrome/Edge/Safari recentes animam a entrada dos blocos só com CSS
 * (scroll-driven animations). Aqui fica o plano B para os demais navegadores,
 * e a lógica de esconder o botão "ir para os palpites" quando eles já estão na tela.
 */
export function Revelar() {
  useEffect(() => {
    const raiz = document.documentElement;
    const cssNativo = CSS.supports("animation-timeline: view()");
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const limpar: Array<() => void> = [];

    // A história aparece depois da checagem da senha, então o navegador não acha o #trecho
    // a tempo (ex.: /palpites leva a /#palpites). Aqui o conteúdo já existe: rola até ele.
    const alvoDoLink = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    alvoDoLink?.scrollIntoView({ behavior: "instant" });

    if (!cssNativo && !semMovimento) {
      raiz.dataset.io = "1";
      const observador = new IntersectionObserver(
        (entradas) => {
          for (const e of entradas) {
            if (e.isIntersecting) {
              (e.target as HTMLElement).dataset.visivel = "1";
              observador.unobserve(e.target);
            }
          }
        },
        { rootMargin: "0px 0px -10% 0px" },
      );
      document.querySelectorAll("[data-reveal]").forEach((el) => observador.observe(el));
      limpar.push(() => {
        observador.disconnect();
        delete raiz.dataset.io;
      });
    }

    const botao = document.querySelector<HTMLElement>("[data-ir-palpites]");
    const alvo = document.getElementById("palpites");
    if (botao && alvo) {
      const observadorBotao = new IntersectionObserver(([e]) => {
        botao.dataset.oculto = e.isIntersecting ? "1" : "";
      });
      observadorBotao.observe(alvo);
      limpar.push(() => observadorBotao.disconnect());
    }

    return () => limpar.forEach((fn) => fn());
  }, []);

  return null;
}
