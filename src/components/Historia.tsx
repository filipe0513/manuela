import type { Historia as TipoHistoria } from "@/content/tipos";
import { Bolota, Cogumelo, Ramo } from "./Ilustracoes";
import { Revelar } from "./Revelar";

export function Historia({ historia }: { historia: TipoHistoria }) {
  return (
    <>
      <header className="capa">
        <Ramo className="d-ramo-esq" />
        <Cogumelo className="d-cogu-dir" />
        <Bolota className="d-bolota" />
        <p className="capa__selo">Uma história em nove meses</p>
        <h1 className="capa__nome">Manuela</h1>
        <p className="capa__seta" aria-hidden="true">↓</p>
      </header>

      {historia.meses.map((mes, i) => (
        <section key={mes.id} id={mes.id} className="mes" aria-labelledby={`titulo-${mes.id}`}>
          {i % 2 === 0 ? <Cogumelo className="d-mes-dir" /> : <Ramo className="d-mes-esq" />}
          <h2 id={`titulo-${mes.id}`} className="mes__titulo" data-reveal>
            {mes.titulo}
          </h2>

          {mes.blocos.length === 0 && mes.emBreve && (
            <p className="mes__em-breve" data-reveal>
              {mes.emBreve}
            </p>
          )}

          {mes.blocos.map((bloco, i) =>
            bloco.tipo === "texto" ? (
              <p key={i} className="mes__texto" data-reveal>
                {bloco.texto}
              </p>
            ) : (
              <figure key={i} className="mes__foto" data-reveal>
                {/* eslint-disable-next-line @next/next/no-img-element -- rota protegida por senha, não passa pelo otimizador */}
                <img src={`/midia/${encodeURIComponent(bloco.arquivo)}`} alt={bloco.alt} loading="lazy" decoding="async" />
                {bloco.legenda && <figcaption>{bloco.legenda}</figcaption>}
              </figure>
            ),
          )}
        </section>
      ))}

      <section id="palpites" className="palpites" aria-labelledby="titulo-palpites">
        <Ramo className="d-ramo-esq" />
        <Cogumelo className="d-cogu-dir" />
        <h2 id="titulo-palpites" className="mes__titulo" data-reveal>
          Palpites
        </h2>
        <p className="mes__texto" data-reveal>
          Em construção: aqui entram os palpites M-A-N-U-E-L-A.
        </p>
      </section>

      <footer className="fecho">
        <p className="fecho__obrigada" data-reveal>Obrigada pela visita!</p>
        <p className="fecho__nome" data-reveal>Manuela</p>
      </footer>

      <a href="#palpites" className="ir-palpites" data-ir-palpites>
        ir para os palpites ↓
      </a>
      <Revelar />
    </>
  );
}
