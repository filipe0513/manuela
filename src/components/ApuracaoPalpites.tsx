"use client";

import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore, useTransition } from "react";
import { PERGUNTAS, type Apuracao } from "@/content/palpites";
import {
  assinarMeusPalpites,
  interpretarMeusPalpites,
  lerMeusPalpitesBruto,
  type MeusPalpites,
} from "@/lib/meus-palpites";

type Props = {
  apuracao: Apuracao;
  /** Palpite de quem acabou de enviar. Sem isso, usa o que este aparelho guardou ao palpitar. */
  minhas?: MeusPalpites | null;
  /** Mostra o botão "Atualizar" (na página /apuracao). */
  atualizavel?: boolean;
};

/**
 * "Como o pessoal palpitou até agora": por pergunta, na ordem do quiz, com as opções
 * mais votadas primeiro. O palpite de quem está olhando vem destacado.
 */
export function ApuracaoPalpites({ apuracao, minhas, atualizavel = false }: Props) {
  const guardado = useSyncExternalStore(assinarMeusPalpites, lerMeusPalpitesBruto, () => null);
  const meus = useMemo(() => minhas ?? interpretarMeusPalpites(guardado), [minhas, guardado]);

  const router = useRouter();
  const [atualizando, iniciar] = useTransition();

  const quantos =
    apuracao.participantes === 1 ? "1 pessoa já palpitou" : `${apuracao.participantes} pessoas já palpitaram`;

  return (
    <section className="apuracao" aria-labelledby="titulo-apuracao" aria-busy={atualizando || undefined}>
      <h3 id="titulo-apuracao" className="quiz__titulo">
        Como o pessoal palpitou
      </h3>

      {apuracao.participantes === 0 ? (
        <p className="quiz__texto">Ninguém palpitou ainda. Que tal ser a primeira pessoa?</p>
      ) : (
        <p className="quiz__texto">
          {quantos}
          {minhas ? ", contando você" : ""}.
        </p>
      )}

      {atualizavel && (
        <button type="button" className="botao botao--contorno apuracao__atualizar" disabled={atualizando} onClick={() => iniciar(() => router.refresh())}>
          {atualizando ? "Atualizando…" : "Atualizar"}
        </button>
      )}

      {apuracao.participantes > 0 &&
        apuracao.perguntas.map((resultado) => {
          const pergunta = PERGUNTAS.find((p) => p.id === resultado.id);
          if (!pergunta) return null;
          const minha = meus?.[resultado.id];
          return (
            <div key={resultado.id} className="apuracao__pergunta" role="group" aria-labelledby={`ap-${resultado.id}`}>
              <h4 id={`ap-${resultado.id}`} className="apuracao__titulo">
                <span className="apuracao__letra" aria-hidden="true">
                  {pergunta.letra}
                </span>
                {pergunta.pergunta}
              </h4>
              <ul className="apuracao__lista">
                {resultado.opcoes.map((opcao) => {
                  const souEu = minha?.escolha === opcao.chave;
                  // Quem respondeu "Outro…" vê o próprio texto; ninguém vê o texto dos outros.
                  const texto = souEu && minha?.outro ? `${opcao.rotulo} ${minha.outro}` : opcao.rotulo;
                  return (
                    <li key={opcao.chave} className="apuracao__opcao" data-minha={souEu ? "1" : undefined}>
                      <span className="apuracao__rotulo">
                        {texto}
                        {souEu && <span className="apuracao__voce"> · seu palpite</span>}
                      </span>
                      <span className="apuracao__valor">{Math.round(opcao.percentual)}%</span>
                      <span className="apuracao__barra" aria-hidden="true">
                        <span style={{ width: `${opcao.percentual}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
    </section>
  );
}
