"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  apagarGrupo,
  apagarMomento,
  moverMomento,
  moverParaGrupo,
  moverParaMes,
  sairAdmin,
  salvarGrupo,
  salvarMiniatura,
  trocarSenhaSite,
  type Resultado,
} from "@/app/admin/actions";
import { MESES } from "@/content/meses";
import type { Grupo, Item, Momento } from "@/content/tipos";
import { Polaroid } from "../Polaroid";
import { comprimirFoto, LADO_MINI } from "./comprimir";
import { FormMomento } from "./FormMomento";

type MesAdmin = { id: string; titulo: string; itens: Item[] };

/**
 * O que está aberto para edição: "novo:<mes>" (momento novo), "grupo-novo:<mes>", "grupo:<id>" (renomear),
 * "em:<grupo>" (momento novo dentro do grupo) ou o id de um momento (editar).
 */
type Aberto = string | null;

type Pedido = { tipo: "momento"; momento: Momento } | { tipo: "grupo"; grupo: Grupo; mes: MesAdmin };

export function PainelAdmin({ meses, senha }: { meses: MesAdmin[]; senha: string }) {
  const [aberto, setAberto] = useState<Aberto>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const [paraApagar, setParaApagar] = useState<Pedido | null>(null);
  // Abre o último mês com conteúdo (onde provavelmente vai o próximo momento).
  const mesInicial = [...meses].reverse().find((m) => m.itens.length > 0)?.id ?? meses[0]?.id;

  function executar(acao: () => Promise<Resultado>) {
    setErro(null);
    setAviso(null);
    iniciar(async () => {
      try {
        const r = await acao();
        if (!r.ok) setErro(r.erro ?? "Algo deu errado.");
        else if (r.aviso) setAviso(r.aviso);
      } catch {
        setErro("Algo deu errado. Recarregue a página.");
      }
    });
  }

  function confirmarApagar() {
    if (!paraApagar) return;
    const pedido = paraApagar;
    setParaApagar(null);
    executar(() => (pedido.tipo === "grupo" ? apagarGrupo(pedido.grupo.id) : apagarMomento(pedido.momento.id)));
  }

  /** Ações de um momento: subir, descer, editar, mover (de grupo ou de mês) e apagar. */
  function acoes(momento: Momento, mes: MesAdmin, i: number, total: number, grupo?: Grupo) {
    const gruposDoMes = mes.itens.flatMap((item) => (item.tipo === "grupo" ? [item.grupo] : []));
    return (
      <div className="admin-momento__acoes">
        <button type="button" aria-label="Subir" disabled={ocupado || i === 0} onClick={() => executar(() => moverMomento(momento.id, "cima"))}>
          ↑
        </button>
        <button type="button" aria-label="Descer" disabled={ocupado || i === total - 1} onClick={() => executar(() => moverMomento(momento.id, "baixo"))}>
          ↓
        </button>
        <button type="button" disabled={ocupado} onClick={() => setAberto(momento.id)}>
          Editar
        </button>
        <SeletorMover
          disabled={ocupado}
          mesAtual={mes.id}
          grupos={gruposDoMes.filter((g) => g.id !== grupo?.id)}
          podeSair={Boolean(grupo)}
          aoEscolher={(valor) => {
            if (valor.startsWith("m:")) executar(() => moverParaMes(momento.id, valor.slice(2)));
            else executar(() => moverParaGrupo(momento.id, valor.slice(2)));
          }}
        />
        <button type="button" className="admin-momento__apagar" disabled={ocupado} onClick={() => setParaApagar({ tipo: "momento", momento })}>
          Apagar
        </button>
      </div>
    );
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
      {aviso && (
        <p role="status" className="admin__aviso admin__erro--fixo">
          {aviso}
        </p>
      )}

      <SenhaSite senha={senha} />
      <Miniaturas
        arquivos={meses.flatMap((mes) =>
          mes.itens
            .flatMap((item) => (item.tipo === "momento" ? [item.momento] : item.grupo.momentos))
            .flatMap((momento) => (momento.foto?.arquivo ? [momento.foto.arquivo] : [])),
        )}
      />

      {meses.map((mes) => (
        <details key={mes.id} className="admin-mes" open={mes.id === mesInicial}>
          <summary>
            <span className="admin-mes__titulo">{mes.titulo}</span>
            <span className="admin-mes__contagem">
              {mes.itens.length} {mes.itens.length === 1 ? "item" : "itens"}
            </span>
          </summary>

          <ol className="admin-mes__lista">
            {mes.itens.map((item, i) => {
              const lado = i % 2 === 0 ? "esq" : "dir";

              if (item.tipo === "momento") {
                const { momento } = item;
                return (
                  <li key={momento.id} className="admin-momento">
                    {aberto === momento.id ? (
                      <FormMomento mes={mes} momento={momento} lado={lado} onFechar={() => setAberto(null)} />
                    ) : (
                      <>
                        <Polaroid momento={momento} lado={lado} className="polaroid--mini" />
                        {acoes(momento, mes, i, mes.itens.length)}
                      </>
                    )}
                  </li>
                );
              }

              const { grupo } = item;
              return (
                <li key={grupo.id} className="admin-grupo">
                  <details open>
                    <summary className="admin-grupo__topo">
                      <span className="admin-grupo__titulo">{grupo.titulo}</span>
                      <span className="admin-mes__contagem">
                        {grupo.momentos.length} {grupo.momentos.length === 1 ? "momento" : "momentos"}
                      </span>
                    </summary>

                    <div className="admin-grupo__acoes admin-momento__acoes">
                      <button type="button" aria-label="Subir grupo" disabled={ocupado || i === 0} onClick={() => executar(() => moverMomento(grupo.id, "cima"))}>
                        ↑
                      </button>
                      <button type="button" aria-label="Descer grupo" disabled={ocupado || i === mes.itens.length - 1} onClick={() => executar(() => moverMomento(grupo.id, "baixo"))}>
                        ↓
                      </button>
                      <button type="button" disabled={ocupado} onClick={() => setAberto(`grupo:${grupo.id}`)}>
                        Renomear
                      </button>
                      <SeletorMover
                        disabled={ocupado}
                        mesAtual={mes.id}
                        grupos={[]}
                        podeSair={false}
                        aoEscolher={(valor) => executar(() => moverParaMes(grupo.id, valor.slice(2)))}
                      />
                      <button type="button" className="admin-momento__apagar" disabled={ocupado} onClick={() => setParaApagar({ tipo: "grupo", grupo, mes })}>
                        Apagar grupo
                      </button>
                    </div>

                    {aberto === `grupo:${grupo.id}` && (
                      <FormGrupo
                        titulo={grupo.titulo}
                        rotulo="Renomear"
                        onFechar={() => setAberto(null)}
                        onSalvar={(titulo) => salvarGrupo({ id: grupo.id, titulo })}
                      />
                    )}

                    <ol className="admin-mes__lista admin-grupo__lista">
                      {grupo.momentos.map((momento, j) => {
                        const ladoInterno = j % 2 === 0 ? "esq" : "dir";
                        return (
                          <li key={momento.id} className="admin-momento">
                            {aberto === momento.id ? (
                              <FormMomento mes={mes} momento={momento} lado={ladoInterno} onFechar={() => setAberto(null)} />
                            ) : (
                              <>
                                <Polaroid momento={momento} lado={ladoInterno} className="polaroid--mini" />
                                {acoes(momento, mes, j, grupo.momentos.length, grupo)}
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ol>

                    {aberto === `em:${grupo.id}` ? (
                      <FormMomento mes={mes} grupoId={grupo.id} lado={grupo.momentos.length % 2 === 0 ? "esq" : "dir"} onFechar={() => setAberto(null)} />
                    ) : (
                      <button type="button" className="botao botao--contorno admin-mes__novo" onClick={() => setAberto(`em:${grupo.id}`)}>
                        ＋ momento no grupo
                      </button>
                    )}
                  </details>
                </li>
              );
            })}
          </ol>

          {aberto === `novo:${mes.id}` && (
            <FormMomento mes={mes} lado={mes.itens.length % 2 === 0 ? "esq" : "dir"} onFechar={() => setAberto(null)} />
          )}
          {aberto === `grupo-novo:${mes.id}` && (
            <FormGrupo
              titulo=""
              rotulo="Criar grupo"
              onFechar={() => setAberto(null)}
              onSalvar={(titulo) => salvarGrupo({ mes: mes.id, titulo })}
            />
          )}
          {aberto !== `novo:${mes.id}` && aberto !== `grupo-novo:${mes.id}` && (
            <div className="admin-mes__novos">
              <button type="button" className="botao admin-mes__novo" onClick={() => setAberto(`novo:${mes.id}`)}>
                ＋ momento
              </button>
              <button type="button" className="botao botao--contorno admin-mes__novo" onClick={() => setAberto(`grupo-novo:${mes.id}`)}>
                ＋ grupo
              </button>
            </div>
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
            {paraApagar.tipo === "grupo" ? (
              <>
                <h2 id="admin-modal-titulo">Apagar o grupo “{paraApagar.grupo.titulo}”?</h2>
                <p>
                  {paraApagar.grupo.momentos.length === 0
                    ? "O grupo está vazio."
                    : `${paraApagar.grupo.momentos.length === 1 ? "O momento dele" : `Os ${paraApagar.grupo.momentos.length} momentos dele`} não ${paraApagar.grupo.momentos.length === 1 ? "será apagado" : "serão apagados"}: ${paraApagar.grupo.momentos.length === 1 ? "volta solto" : "voltam soltos"} para ${paraApagar.mes.titulo}.`}
                </p>
              </>
            ) : (
              <>
                <h2 id="admin-modal-titulo">Apagar este momento?</h2>
                <p>
                  {paraApagar.momento.texto ? (
                    <strong>
                      “{paraApagar.momento.texto.length > 60 ? `${paraApagar.momento.texto.slice(0, 60)}…` : paraApagar.momento.texto}”
                    </strong>
                  ) : null}
                  {paraApagar.momento.texto ? " " : ""}A foto também é apagada e não dá para desfazer.
                </p>
              </>
            )}
            <div className="admin-modal__acoes">
              <button type="button" className="botao botao--leve" autoFocus onClick={() => setParaApagar(null)}>
                Cancelar
              </button>
              <button type="button" className="botao admin-modal__apagar" onClick={confirmarApagar}>
                {paraApagar.tipo === "grupo" ? "Apagar grupo" : "Apagar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function SenhaSite({ senha }: { senha: string }) {
  const [nova, setNova] = useState("");
  const [retorno, setRetorno] = useState<Resultado | null>(null);
  const [salvando, iniciar] = useTransition();

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    setRetorno(null);
    iniciar(async () => {
      try {
        const r = await trocarSenhaSite(nova);
        setRetorno(r);
        if (r.ok) setNova("");
      } catch {
        setRetorno({ ok: false, erro: "Não consegui trocar a senha. Recarregue a página." });
      }
    });
  }

  return (
    <details className="admin-mes">
      <summary>
        <span className="admin-mes__titulo">Senha do site</span>
        <span className="admin-mes__contagem">
          {senha.slice(0, 2)}/{senha.slice(2)}
        </span>
      </summary>

      <form className="form-momento" onSubmit={salvar}>
        <label className="campo">
          Nova senha (dia e mês)
          <input value={nova} inputMode="numeric" maxLength={5} placeholder="dd/mm" autoComplete="off" onChange={(e) => setNova(e.target.value)} />
        </label>
        {retorno && !retorno.ok && (
          <p role="alert" className="admin__erro">
            {retorno.erro}
          </p>
        )}
        {retorno?.ok && (
          <p role="status" className="admin__aviso">
            Senha trocada. Já está valendo.
          </p>
        )}
        <div className="form-momento__acoes">
          <button type="submit" className="botao" disabled={salvando || !nova}>
            {salvando ? "Salvando…" : "Trocar senha"}
          </button>
        </div>
      </form>
    </details>
  );
}

/** Cria, no próprio navegador, as miniaturas das fotos enviadas antes de elas existirem. */
function Miniaturas({ arquivos }: { arquivos: string[] }) {
  const [andamento, setAndamento] = useState<string | null>(null);
  const [rodando, setRodando] = useState(false);

  async function criar() {
    setRodando(true);
    let criadas = 0;
    let falhas = 0;
    for (const [i, arquivo] of arquivos.entries()) {
      setAndamento(`Foto ${i + 1} de ${arquivos.length}…`);
      try {
        const resposta = await fetch(`/midia/${arquivo}?mini`, { cache: "no-store" });
        if (!resposta.ok) throw new Error(String(resposta.status));
        // Já tem miniatura: o redirecionamento parou na pasta mini/.
        if (new URL(resposta.url).pathname.includes("/mini/")) continue;
        const dados = new FormData();
        dados.set("arquivo", arquivo);
        dados.set("mini", await comprimirFoto(await resposta.blob(), LADO_MINI));
        if (!(await salvarMiniatura(dados)).ok) throw new Error("não salvou");
        criadas++;
      } catch {
        falhas++;
      }
    }
    setAndamento(`Pronto: ${criadas} criadas${falhas ? `, ${falhas} falharam (toque de novo para tentar)` : ""}.`);
    setRodando(false);
  }

  return (
    <details className="admin-mes">
      <summary>
        <span className="admin-mes__titulo">Miniaturas</span>
      </summary>
      <div className="form-momento">
        <p>Versões menores das fotos, para o site abrir rápido em internet fraca. Fotos novas já ganham a delas.</p>
        {andamento && <p role="status">{andamento}</p>}
        <button type="button" className="botao" disabled={rodando || arquivos.length === 0} onClick={criar}>
          {rodando ? "Criando…" : "Criar as que faltam"}
        </button>
      </div>
    </details>
  );
}

/** Um único seletor para mudar de grupo ou de mês. O valor é "g:<id>" (grupo; vazio = soltar) ou "m:<mês>". */
function SeletorMover({
  disabled,
  mesAtual,
  grupos,
  podeSair,
  aoEscolher,
}: {
  disabled: boolean;
  mesAtual: string;
  grupos: Grupo[];
  podeSair: boolean;
  aoEscolher: (valor: string) => void;
}) {
  return (
    <select
      className="admin-mover"
      aria-label="Mover para…"
      value=""
      disabled={disabled}
      onChange={(e) => e.target.value && aoEscolher(e.target.value)}
    >
      <option value="">Mover…</option>
      {(podeSair || grupos.length > 0) && (
        <optgroup label="Grupo">
          {podeSair && <option value="g:">Fora do grupo</option>}
          {grupos.map((g) => (
            <option key={g.id} value={`g:${g.id}`}>
              {g.titulo}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Mês">
        {MESES.filter((m) => m.id !== mesAtual).map((m) => (
          <option key={m.id} value={`m:${m.id}`}>
            {m.titulo}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

function FormGrupo({
  titulo: inicial,
  rotulo,
  onFechar,
  onSalvar,
}: {
  titulo: string;
  rotulo: string;
  onFechar: () => void;
  onSalvar: (titulo: string) => Promise<Resultado>;
}) {
  const [titulo, setTitulo] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);
    iniciar(async () => {
      try {
        const r = await onSalvar(titulo);
        if (r.ok) onFechar();
        else setErro(r.erro);
      } catch {
        setErro("Não consegui salvar. Tente de novo.");
      }
    });
  }

  return (
    <form className="form-momento form-grupo" onSubmit={salvar}>
      <label className="campo">
        Título do grupo
        <input value={titulo} maxLength={80} autoFocus placeholder="Ex.: Viagem a Sintra" onChange={(e) => setTitulo(e.target.value)} />
      </label>
      {erro && (
        <p role="alert" className="admin__erro">
          {erro}
        </p>
      )}
      <div className="form-momento__acoes">
        <button type="button" className="botao botao--leve" onClick={onFechar} disabled={salvando}>
          Cancelar
        </button>
        <button type="submit" className="botao" disabled={salvando}>
          {salvando ? "Salvando…" : rotulo}
        </button>
      </div>
    </form>
  );
}
