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

    // Barra com o nome do mês: aparece quando o título grande do mês já saiu da tela por cima,
    // e some quando o mês termina. Assim, num mês comprido, dá para saber onde se está.
    const barraMes = document.querySelector<HTMLElement>("[data-mes-fixo]");
    const secoes = Array.from(document.querySelectorAll<HTMLElement>("section.mes"));
    if (barraMes && secoes.length > 0) {
      const altura = barraMes.offsetHeight;
      let agendado = false;
      const atualizar = () => {
        agendado = false;
        let titulo = "";
        for (const secao of secoes) {
          const caixa = secao.getBoundingClientRect();
          const grande = secao.querySelector(".mes__titulo");
          if (caixa.top <= 0 && caixa.bottom > altura && grande && grande.getBoundingClientRect().bottom < 0) {
            titulo = grande.textContent ?? "";
            break;
          }
        }
        if (titulo) barraMes.textContent = titulo;
        barraMes.dataset.visivel = titulo ? "1" : "";
      };
      const aoRolar = () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(atualizar);
      };
      window.addEventListener("scroll", aoRolar, { passive: true });
      window.addEventListener("resize", aoRolar);
      atualizar();
      limpar.push(() => {
        window.removeEventListener("scroll", aoRolar);
        window.removeEventListener("resize", aoRolar);
      });
    }

    // Fotos em lotes, um mês por vez: chegando nas últimas de um mês, o seguinte já é pedido
    // inteiro. As fotos dentro do visualizador de grupo continuam só quando ele é aberto.
    if (secoes.length > 0) {
      const carregar = (secao?: HTMLElement) =>
        secao?.querySelectorAll("img").forEach((img) => {
          if (!img.closest("dialog")) img.loading = "eager";
        });
      // Mês que entra na tela (inclusive quando se pula direto para ele).
      const noMes = new IntersectionObserver((entradas) => {
        for (const e of entradas) if (e.isIntersecting) carregar(e.target as HTMLElement);
      });
      const noFim = new IntersectionObserver((entradas) => {
        for (const e of entradas) {
          const secao = e.target.closest<HTMLElement>("section.mes");
          if (e.isIntersecting && secao) carregar(secoes[secoes.indexOf(secao) + 1]);
        }
      });
      carregar(secoes[0]);
      for (const secao of secoes) {
        noMes.observe(secao);
        Array.from(secao.querySelectorAll(":scope > .polaroid, :scope > .grupo"))
          .slice(-2)
          .forEach((item) => noFim.observe(item));
      }
      limpar.push(() => {
        noMes.disconnect();
        noFim.disconnect();
      });
    }

    return () => limpar.forEach((fn) => fn());
  }, []);

  return null;
}
