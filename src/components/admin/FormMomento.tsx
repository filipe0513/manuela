"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { salvarMomento } from "@/app/admin/actions";
import { TEXTO_MAX, type Momento } from "@/content/tipos";
import { Polaroid } from "../Polaroid";
import { comprimirFoto, LADO_MINI } from "./comprimir";

type Props = {
  mes: { id: string; titulo: string };
  /** Sem momento: cria um novo no fim do mês. */
  momento?: Momento;
  /** Cria o momento dentro deste grupo (só vale sem `momento`). */
  grupoId?: string;
  lado: "esq" | "dir";
  onFechar: () => void;
};

/** Primeiro passo do formulário: o que este momento tem. Só os campos desse tipo aparecem. */
type Tipo = "foto" | "texto" | "foto-texto";

const TIPOS: { id: Tipo; rotulo: string }[] = [
  { id: "foto", rotulo: "Só foto" },
  { id: "texto", rotulo: "Só texto" },
  { id: "foto-texto", rotulo: "Foto e texto" },
];

function tipoInicial(momento?: Momento): Tipo {
  if (!momento) return "foto";
  if (momento.foto && momento.texto) return "foto-texto";
  return momento.foto ? "foto" : "texto";
}

export function FormMomento({ mes, momento, grupoId, lado, onFechar }: Props) {
  const ids = useId();
  const [tipo, setTipo] = useState<Tipo>(tipoInicial(momento));
  const [texto, setTexto] = useState(momento?.texto ?? "");
  const [alt, setAlt] = useState(momento?.foto && momento.foto.alt !== `Foto de ${mes.titulo}` ? momento.foto.alt : "");
  const [fotoNova, setFotoNova] = useState<{ blob: Blob; mini: Blob; url: string } | null>(null);
  const [removerFoto, setRemoverFoto] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  // Libera a prévia local quando ela muda ou o formulário fecha.
  useEffect(
    () => () => {
      if (fotoNova) URL.revokeObjectURL(fotoNova.url);
    },
    [fotoNova],
  );

  // O que escolhi num tipo não se perde ao trocar de tipo; só vale o que o tipo atual usa.
  const usaFoto = tipo !== "texto";
  const usaTexto = tipo !== "foto";
  const temFotoAtual = Boolean(momento?.foto) && !removerFoto;
  const temFoto = usaFoto && (Boolean(fotoNova) || temFotoAtual);
  const textoFinal = usaTexto ? texto.trim() : "";
  const altFinal = alt.trim() || `Foto de ${mes.titulo}`;
  const previa: Omit<Momento, "id"> = {
    texto: textoFinal || undefined,
    foto: temFoto ? { arquivo: fotoNova ? "" : (momento?.foto?.arquivo ?? ""), alt: altFinal } : undefined,
  };

  async function escolherFoto(evento: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    setErro(null);
    setPreparando(true);
    try {
      const blob = await comprimirFoto(arquivo);
      const mini = await comprimirFoto(blob, LADO_MINI);
      setFotoNova({ blob, mini, url: URL.createObjectURL(blob) });
      setRemoverFoto(false);
    } catch {
      setErro("Não consegui abrir essa foto. Tente outra.");
    } finally {
      setPreparando(false);
    }
  }

  function tirarFoto() {
    setFotoNova(null);
    if (momento?.foto) setRemoverFoto(true);
  }

  function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    if (usaFoto && !temFoto) {
      setErro("Escolha a foto.");
      return;
    }
    if (usaTexto && !textoFinal) {
      setErro("Escreva o texto.");
      return;
    }

    const dados = new FormData();
    if (momento) dados.set("id", momento.id);
    dados.set("mes", mes.id);
    if (!momento && grupoId) dados.set("grupo", grupoId);
    dados.set("texto", textoFinal);
    if (usaFoto) dados.set("alt", alt);
    // Mudou para "só texto": a foto que existia sai do momento (e do storage).
    if (removerFoto || (!usaFoto && momento?.foto)) dados.set("removerFoto", "1");
    if (usaFoto && fotoNova) {
      dados.set("foto", fotoNova.blob, fotoNova.blob.type === "image/webp" ? "foto.webp" : "foto.jpg");
      dados.set("mini", fotoNova.mini);
    }

    setErro(null);
    iniciar(async () => {
      try {
        const resultado = await salvarMomento(dados);
        if (resultado.ok) onFechar();
        else setErro(resultado.erro);
      } catch {
        setErro("Não consegui salvar. Confira a conexão e tente de novo.");
      }
    });
  }

  return (
    <form className="form-momento" onSubmit={salvar}>
      <fieldset className="form-momento__tipo" disabled={salvando}>
        <legend className="visualmente-oculto">O que tem neste momento?</legend>
        {TIPOS.map((t) => (
          <label key={t.id} className="form-momento__opcao">
            <input type="radio" name={`${ids}-tipo`} checked={tipo === t.id} onChange={() => setTipo(t.id)} />
            <span>{t.rotulo}</span>
          </label>
        ))}
      </fieldset>

      <div className="form-momento__previa" aria-hidden={!temFoto && !textoFinal}>
        {temFoto || textoFinal ? (
          <Polaroid momento={previa} lado={lado} srcPrevia={fotoNova?.url} className="polaroid--mini" />
        ) : (
          <p className="form-momento__vazio">Prévia aparece aqui</p>
        )}
      </div>

      {usaFoto && (
        <>
          <div className="form-momento__foto">
            <label className="botao botao--contorno">
              {preparando ? "Preparando…" : temFoto ? "Trocar foto" : "Escolher foto"}
              <input type="file" accept="image/*" onChange={escolherFoto} disabled={preparando || salvando} hidden />
            </label>
            {temFoto && (
              <button type="button" className="botao botao--leve" onClick={tirarFoto} disabled={salvando}>
                Remover foto
              </button>
            )}
          </div>

          <label className="campo" htmlFor={`${ids}-alt`}>
            Descrição da foto para leitores de tela (opcional)
            <input
              id={`${ids}-alt`}
              value={alt}
              maxLength={200}
              placeholder={`Foto de ${mes.titulo}`}
              onChange={(e) => setAlt(e.target.value)}
            />
          </label>
        </>
      )}

      {usaTexto && (
        <label className="campo" htmlFor={`${ids}-texto`}>
          {usaFoto ? "Texto (vai na faixa da polaroid)" : "Texto (ocupa a polaroid inteira)"}
          <textarea
            id={`${ids}-texto`}
            value={texto}
            maxLength={TEXTO_MAX}
            rows={4}
            onChange={(e) => setTexto(e.target.value)}
          />
          <small>
            {texto.length}/{TEXTO_MAX}
          </small>
        </label>
      )}

      {erro && (
        <p role="alert" className="admin__erro">
          {erro}
        </p>
      )}

      <div className="form-momento__acoes">
        <button type="button" className="botao botao--leve" onClick={onFechar} disabled={salvando}>
          Cancelar
        </button>
        <button type="submit" className="botao" disabled={salvando || preparando}>
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </form>
  );
}
