"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { salvarMomento } from "@/app/admin/actions";
import { TEXTO_MAX, type Momento } from "@/content/tipos";
import { Polaroid } from "../Polaroid";
import { comprimirFoto } from "./comprimir";

type Props = {
  mes: { id: string; titulo: string };
  /** Sem momento: cria um novo no fim do mês. */
  momento?: Momento;
  lado: "esq" | "dir";
  onFechar: () => void;
};

export function FormMomento({ mes, momento, lado, onFechar }: Props) {
  const ids = useId();
  const [texto, setTexto] = useState(momento?.texto ?? "");
  const [alt, setAlt] = useState(momento?.foto && momento.foto.alt !== `Foto de ${mes.titulo}` ? momento.foto.alt : "");
  const [fotoNova, setFotoNova] = useState<{ blob: Blob; url: string } | null>(null);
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

  const temFotoAtual = Boolean(momento?.foto) && !removerFoto;
  const temFoto = Boolean(fotoNova) || temFotoAtual;
  const altFinal = alt.trim() || `Foto de ${mes.titulo}`;
  const previa: Omit<Momento, "id"> = {
    texto: texto.trim() || undefined,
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
      setFotoNova({ blob, url: URL.createObjectURL(blob) });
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
    if (!texto.trim() && !temFoto) {
      setErro("Coloque uma foto, um texto ou os dois.");
      return;
    }
    const dados = new FormData();
    if (momento) dados.set("id", momento.id);
    dados.set("mes", mes.id);
    dados.set("texto", texto);
    dados.set("alt", alt);
    if (removerFoto) dados.set("removerFoto", "1");
    if (fotoNova) dados.set("foto", fotoNova.blob, fotoNova.blob.type === "image/webp" ? "foto.webp" : "foto.jpg");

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
      <div className="form-momento__previa" aria-hidden={!temFoto && !texto.trim()}>
        {temFoto || texto.trim() ? (
          <Polaroid momento={previa} lado={lado} srcPrevia={fotoNova?.url} className="polaroid--mini" />
        ) : (
          <p className="form-momento__vazio">Prévia aparece aqui</p>
        )}
      </div>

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

      <label className="campo" htmlFor={`${ids}-texto`}>
        Texto {temFoto ? "(vai na faixa da polaroid)" : "(ocupa a polaroid inteira)"}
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

      {temFoto && (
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
