"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { enviarPalpites, verificarEmail } from "@/app/palpites/actions";
import { OUTRO, PERGUNTAS, type Apuracao, type Resposta } from "@/content/palpites";
import { guardarMeusPalpites } from "@/lib/meus-palpites";
import { ApuracaoPalpites } from "./ApuracaoPalpites";

const TOTAL = PERGUNTAS.length;
// etapa 0 = quem é você, 1..TOTAL = perguntas, TOTAL+1 = resumo, TOTAL+2 = enviado
const RESUMO = TOTAL + 1;
const ENVIADO = TOTAL + 2;

export function Palpites() {
  const [etapa, setEtapa] = useState(0);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [consentimento, setConsentimento] = useState(false);
  const [respostas, setRespostas] = useState<Record<string, Resposta>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [apuracao, setApuracao] = useState<Apuracao | null>(null);
  const [enviando, iniciar] = useTransition();

  const pergunta = etapa >= 1 && etapa <= TOTAL ? PERGUNTAS[etapa - 1] : null;
  const atual = pergunta ? respostas[pergunta.id] : undefined;

  function escolher(id: string, resposta: Resposta) {
    setRespostas((r) => ({ ...r, [id]: resposta }));
    setErro(null);
  }

  function respondida(id: string): boolean {
    const r = respostas[id];
    if (!r) return false;
    return r.escolha !== OUTRO || (r.outro ?? "").trim().length > 0;
  }

  function avancar() {
    setErro(null);
    if (etapa === 0) {
      if (nome.trim().length < 2) return setErro("Como eu te chamo? Escreva seu nome para eu saber quem palpitou.");
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
        return setErro("Esse e-mail não parece certo. Pode deixar em branco, se preferir.");
      }
      if (!consentimento) return setErro("Preciso do seu OK para guardar seus dados.");
      // Confere já aqui se o e-mail foi usado, antes de a pessoa responder tudo.
      if (email.trim()) {
        iniciar(async () => {
          const r = await verificarEmail(email);
          if (r.ok) setEtapa(1);
          else setErro(r.erro);
        });
        return;
      }
    } else if (pergunta && !respondida(pergunta.id)) {
      return setErro("Escolha uma opção para continuar.");
    }
    setEtapa((e) => e + 1);
  }

  function enviar() {
    setErro(null);
    iniciar(async () => {
      const resultado = await enviarPalpites({ nome, email, consentimento, respostas });
      if (resultado.ok) {
        guardarMeusPalpites(respostas);
        setApuracao(resultado.apuracao);
        setEtapa(ENVIADO);
      } else {
        setErro(resultado.erro);
        // E-mail repetido: volta ao primeiro passo, onde ele se troca.
        if (resultado.emailEmUso) setEtapa(0);
      }
    });
  }

  function textoDaResposta(id: string): string {
    const r = respostas[id];
    return r?.escolha === OUTRO ? (r.outro ?? "") : (r?.escolha ?? "");
  }

  return (
    <div className="quiz" aria-live="polite">
      <ol className="quiz__letras" aria-label="Progresso">
        {PERGUNTAS.map((p, i) => (
          <li
            key={p.id}
            data-estado={etapa === i + 1 ? "atual" : etapa > i + 1 ? "feita" : "futura"}
            aria-current={etapa === i + 1 ? "step" : undefined}
          >
            <span className="visualmente-oculto">{p.tema}</span>
            <span aria-hidden="true">{p.letra}</span>
          </li>
        ))}
      </ol>

      {etapa === 0 && (
        <form
          className="quiz__passo"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            avancar();
          }}
        >
          <h3 className="quiz__titulo">Quer palpitar sobre mim?</h3>
          <p className="quiz__texto">
            São só 7 perguntinhas. Conforme eu for crescendo, a gente descobre quem acertou!
          </p>
          <label className="campo">
            <span>Como eu te chamo?</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="tio Fulano"
              autoComplete="name"
              maxLength={80}
            />
          </label>
          <label className="campo">
            <span>Seu e-mail (opcional)</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              maxLength={120}
              aria-describedby="dica-email"
            />
            <small id="dica-email">
              Deixe se quiser receber o ranking por e-mail a cada conquista que eu alcançar. Sem e-mail, o palpite vale
              do mesmo jeito.
            </small>
          </label>
          <label className="consentimento">
            <input type="checkbox" checked={consentimento} onChange={(e) => setConsentimento(e.target.checked)} />
            <span>
              Pode guardar meu nome e meus palpites (e meu e-mail, se eu deixei) para a brincadeira. O nome que escrevi
              pode aparecer no ranking.
            </span>
          </label>
          <Rodape erro={erro} />
          <div className="quiz__acoes">
            <button type="submit" className="botao" disabled={enviando}>
              {enviando ? "Conferindo…" : "Começar"}
            </button>
          </div>
        </form>
      )}

      {pergunta && (
        <div className="quiz__passo" role="group" aria-labelledby="pergunta-atual">
          <h3 id="pergunta-atual" className="quiz__titulo">{pergunta.pergunta}</h3>
          <div className="opcoes" role="radiogroup" aria-labelledby="pergunta-atual">
            {pergunta.opcoes.map((opcao) => (
              <label key={opcao} className="opcao">
                <input
                  type="radio"
                  name={pergunta.id}
                  checked={atual?.escolha === opcao}
                  onChange={() => escolher(pergunta.id, { escolha: opcao })}
                />
                <span>{opcao}</span>
              </label>
            ))}
            {pergunta.aceitaOutro && (
              <label className="opcao">
                <input
                  type="radio"
                  name={pergunta.id}
                  checked={atual?.escolha === OUTRO}
                  onChange={() => escolher(pergunta.id, { escolha: OUTRO, outro: atual?.outro ?? "" })}
                />
                <span>Outro…</span>
              </label>
            )}
          </div>
          {atual?.escolha === OUTRO && (
            <label className="campo">
              <span className="visualmente-oculto">Qual?</span>
              <input
                value={atual.outro ?? ""}
                onChange={(e) => escolher(pergunta.id, { escolha: OUTRO, outro: e.target.value })}
                placeholder="Escreva aqui"
                maxLength={60}
                autoFocus
              />
            </label>
          )}
          <Rodape erro={erro} />
          <div className="quiz__acoes">
            <button type="button" className="botao botao--leve" onClick={() => setEtapa((e) => e - 1)}>Voltar</button>
            <button type="button" className="botao" onClick={avancar}>Continuar</button>
          </div>
        </div>
      )}

      {etapa === RESUMO && (
        <div className="quiz__passo">
          <h3 className="quiz__titulo">Confere seus palpites</h3>
          <dl className="resumo">
            {PERGUNTAS.map((p, i) => (
              <div key={p.id}>
                <dt>{p.tema}</dt>
                <dd>
                  {textoDaResposta(p.id)}{" "}
                  <button type="button" className="resumo__editar" onClick={() => setEtapa(i + 1)}>
                    mudar
                  </button>
                </dd>
              </div>
            ))}
          </dl>
          <p className="quiz__texto">Depois de enviar, o palpite fica valendo e não dá para mudar.</p>
          <Rodape erro={erro} />
          <div className="quiz__acoes">
            <button type="button" className="botao botao--leve" onClick={() => setEtapa(TOTAL)}>Voltar</button>
            <button type="button" className="botao" onClick={enviar} disabled={enviando}>
              {enviando ? "Enviando…" : "Enviar palpites"}
            </button>
          </div>
        </div>
      )}

      {etapa === ENVIADO && (
        <div className="quiz__passo quiz__passo--fim">
          <h3 className="quiz__titulo">Palpites enviados!</h3>
          <p className="quiz__texto">
            Obrigada, {nome.trim()}!{" "}
            {email.trim()
              ? "Quando cada conquista chegar, eu te aviso por e-mail com o ranking."
              : "Seu palpite está guardado. Volte mais pra frente para ver quem acertou."}
          </p>
          <p className="quiz__texto">
            Quer ver a apuração de novo mais tarde? Ela fica em <Link href="/apuracao">manuelanasceu.com/apuracao</Link>.
          </p>
        </div>
      )}

      {etapa === ENVIADO && apuracao && <ApuracaoPalpites apuracao={apuracao} minhas={respostas} />}
    </div>
  );
}

function Rodape({ erro }: { erro: string | null }) {
  return erro ? (
    <p role="alert" className="quiz__erro">
      {erro}
    </p>
  ) : null;
}
