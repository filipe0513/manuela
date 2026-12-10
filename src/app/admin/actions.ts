"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { mesValido } from "@/content/meses";
import { TEXTO_MAX } from "@/content/tipos";
import { concederAdmin, encerrarAdmin, exigirAdmin, senhaAdminConfere } from "@/lib/admin";
import { bancoConfigurado } from "@/lib/db";
import * as repo from "@/lib/historia-repo";
import { apagarFoto, salvarFoto, storageDisponivel } from "@/lib/storage";

export type EstadoEntradaAdmin = { erro: string | null };
export type Resultado = { ok: true } | { ok: false; erro: string };

/** A foto chega já comprimida pelo celular (~200–400 KB). Este teto só barra exageros. */
const FOTO_MAX_BYTES = 3.5 * 1024 * 1024;
const UUID = /^[0-9a-f-]{36}$/;

export async function entrarAdmin(_anterior: EstadoEntradaAdmin, dados: FormData): Promise<EstadoEntradaAdmin> {
  const digitada = String(dados.get("senha") ?? "");
  await new Promise((resolver) => setTimeout(resolver, 500));
  if (!senhaAdminConfere(digitada)) return { erro: "Senha errada." };
  await concederAdmin();
  return { erro: null };
}

export async function sairAdmin(): Promise<void> {
  await encerrarAdmin();
  refresh();
}

/** Confere pelos primeiros bytes que é mesmo WebP ou JPEG, sem confiar no tipo informado pelo navegador. */
function extensaoDaFoto(bytes: Uint8Array): "webp" | "jpg" | null {
  const ascii = (de: number, ate: number) => String.fromCharCode(...bytes.subarray(de, ate));
  if (bytes.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  return null;
}

/**
 * Cria (sem id) ou edita (com id) um momento.
 * Campos: id?, mes, texto, alt, foto (arquivo novo, opcional), removerFoto ("1").
 */
export async function salvarMomento(dados: FormData): Promise<Resultado> {
  await exigirAdmin();
  if (!bancoConfigurado()) return { ok: false, erro: "Banco não configurado neste ambiente." };

  const id = String(dados.get("id") ?? "");
  const mes = String(dados.get("mes") ?? "");
  const texto = String(dados.get("texto") ?? "").trim();
  const alt = String(dados.get("alt") ?? "").trim().slice(0, 200);
  const removerFoto = dados.get("removerFoto") === "1";
  const arquivoNovo = dados.get("foto");

  if (texto.length > TEXTO_MAX) return { ok: false, erro: `O texto passou de ${TEXTO_MAX} caracteres.` };

  const atual = id ? (UUID.test(id) ? await repo.buscarMomento(id) : null) : null;
  if (id && !atual) return { ok: false, erro: "Esse momento não existe mais. Recarregue a página." };
  if (!atual && !mesValido(mes)) return { ok: false, erro: "Mês inválido." };

  // Foto nova: valida e sobe antes de gravar no banco.
  let fotoNova: string | null = null;
  if (arquivoNovo instanceof File && arquivoNovo.size > 0) {
    if (!storageDisponivel()) return { ok: false, erro: "Storage de fotos não configurado neste ambiente." };
    if (arquivoNovo.size > FOTO_MAX_BYTES) return { ok: false, erro: "Foto grande demais." };
    const bytes = new Uint8Array(await arquivoNovo.arrayBuffer());
    const extensao = extensaoDaFoto(bytes);
    if (!extensao) return { ok: false, erro: "Formato de foto não reconhecido." };
    fotoNova = `${randomUUID()}.${extensao}`;
    try {
      await salvarFoto(fotoNova, bytes, extensao === "webp" ? "image/webp" : "image/jpeg");
    } catch (erro) {
      console.error("[admin] falha ao subir foto:", erro instanceof Error ? erro.message : erro);
      return { ok: false, erro: "Não consegui subir a foto. Tente de novo." };
    }
  }

  const arquivoFinal = fotoNova ?? (removerFoto ? null : (atual?.arquivo ?? null));
  if (!texto && !arquivoFinal) return { ok: false, erro: "Coloque uma foto, um texto ou os dois." };

  const registro = { texto: texto || null, arquivo: arquivoFinal, alt: arquivoFinal ? alt || null : null };
  try {
    if (atual) await repo.editarMomento(atual.id, registro);
    else await repo.criarMomento(mes as Parameters<typeof repo.criarMomento>[0], registro);
  } catch (erro) {
    console.error("[admin] falha ao salvar momento:", erro instanceof Error ? erro.message : erro);
    if (fotoNova) await apagarFoto(fotoNova).catch(() => {});
    return { ok: false, erro: "Não consegui salvar. Tente de novo." };
  }

  // A foto antiga só sai do storage depois que o banco já não aponta mais para ela.
  if (atual?.arquivo && atual.arquivo !== arquivoFinal) await apagarFotoSemFalhar(atual.arquivo);

  refresh();
  return { ok: true };
}

export async function apagarMomento(id: string): Promise<Resultado> {
  await exigirAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Momento inválido." };
  const atual = await repo.buscarMomento(id);
  if (!atual) {
    refresh();
    return { ok: true };
  }
  await repo.apagarMomento(id);
  if (atual.arquivo) await apagarFotoSemFalhar(atual.arquivo);
  refresh();
  return { ok: true };
}

export async function moverMomento(id: string, direcao: "cima" | "baixo"): Promise<Resultado> {
  await exigirAdmin();
  if (!UUID.test(id) || (direcao !== "cima" && direcao !== "baixo")) return { ok: false, erro: "Pedido inválido." };
  await repo.moverMomento(id, direcao);
  refresh();
  return { ok: true };
}

/** Uma foto órfã no storage não quebra nada; não vale falhar a ação por isso. */
async function apagarFotoSemFalhar(nome: string) {
  try {
    await apagarFoto(nome);
  } catch (erro) {
    console.error("[admin] foto não apagada do storage:", nome, erro instanceof Error ? erro.message : erro);
  }
}
