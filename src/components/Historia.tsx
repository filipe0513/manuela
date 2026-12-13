import type { Historia as TipoHistoria } from "@/content/tipos";
import Link from "next/link";
import { Bolota, Cogumelo, Ramo } from "./Ilustracoes";
import { GrupoFotos } from "./GrupoFotos";
import { Palpites } from "./Palpites";
import { Polaroid } from "./Polaroid";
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

          {mes.itens.length === 0 && mes.emBreve && (
            <p className="mes__em-breve" data-reveal>
              {mes.emBreve}
            </p>
          )}

          {mes.itens.map((item, j) => {
            const lado = j % 2 === 0 ? "esq" : "dir";
            return item.tipo === "momento" ? (
              <Polaroid key={item.momento.id} momento={item.momento} lado={lado} revelar ampliavel />
            ) : (
              <GrupoFotos key={item.grupo.id} grupo={item.grupo} lado={lado} />
            );
          })}
        </section>
      ))}

      <section id="palpites" className="palpites" aria-labelledby="titulo-palpites">
        <Ramo className="d-ramo-esq" />
        <Cogumelo className="d-cogu-dir" />
        <h2 id="titulo-palpites" className="mes__titulo" data-reveal>
          Palpites
        </h2>
        <Palpites />
        <Link href="/apuracao" className="palpites__apuracao">
          Ver como o pessoal já palpitou
        </Link>
      </section>

      <footer className="fecho">
        <p className="fecho__obrigada" data-reveal>Obrigada pela visita!</p>
        <p className="fecho__nome" data-reveal>Manuela</p>
      </footer>

      <div className="mes-fixo" data-mes-fixo aria-hidden="true" />

      <a href="#palpites" className="ir-palpites" data-ir-palpites>
        ir para os palpites ↓
      </a>
      <Revelar />
    </>
  );
}
