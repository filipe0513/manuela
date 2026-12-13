"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { MESES, mesValido } from "@/content/meses";
import { TEXTO_MAX } from "@/content/tipos";
import { concederAdmin, encerrarAdmin, exigirAdmin, senhaAdminConfere } from "@/lib/admin";
import { bancoConfigurado } from "@/lib/db";
import * as repo from "@/lib/historia-repo";
import { normalizarSenha, salvarSenha, senhaValida } from "@/lib/senha";
import { apagarFoto, NOME_VALIDO, salvarFoto, storageDisponivel } from "@/lib/storage";

export type EstadoEntradaAdmin = { erro: string | null };
/** `aviso` é uma mensagem curta de sucesso para o painel mostrar (ex.: para onde o item foi). */
export type Resultado = { ok: true; aviso?: string } | { ok: false; erro: string };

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

/** Troca a senha do site (dia e mês). Quem já tinha entrado precisa digitar a nova. */
export async function trocarSenhaSite(texto: string): Promise<Resultado> {
  await exigirAdmin();
  if (!bancoConfigurado()) return { ok: false, erro: "Banco não configurado neste ambiente." };
  const senha = normalizarSenha(String(texto ?? ""));
  if (!senhaValida(senha)) return { ok: false, erro: "Use dia e mês com 4 números, como 05/03." };
  try {
    await salvarSenha(senha);
  } catch (erro) {
    console.error("[admin] falha ao trocar a senha:", erro instanceof Error ? erro.message : erro);
    return { ok: false, erro: "Não consegui trocar a senha. Tente de novo." };
  }
  refresh();
  return { ok: true };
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
 * Campos: id?, mes, texto, alt, foto (arquivo novo, opcional), mini (a versão pequena dela), removerFoto ("1").
 */
export async function salvarMomento(dados: FormData): Promise<Resultado> {
  await exigirAdmin();
  if (!bancoConfigurado()) return { ok: false, erro: "Banco não configurado neste ambiente." };

  const id = String(dados.get("id") ?? "");
  const mes = String(dados.get("mes") ?? "");
  const grupoId = String(dados.get("grupo") ?? "");
  const texto = String(dados.get("texto") ?? "").trim();
  const alt = String(dados.get("alt") ?? "").trim().slice(0, 200);
  const removerFoto = dados.get("removerFoto") === "1";
  const arquivoNovo = dados.get("foto");

  if (texto.length > TEXTO_MAX) return { ok: false, erro: `O texto passou de ${TEXTO_MAX} caracteres.` };

  const atual = id ? (UUID.test(id) ? await repo.buscarMomento(id) : null) : null;
  if (id && !atual) return { ok: false, erro: "Esse momento não existe mais. Recarregue a página." };
  if (atual && atual.titulo !== null) return { ok: false, erro: "Isso é um grupo, não um momento." };
  if (!atual && !mesValido(mes)) return { ok: false, erro: "Mês inválido." };
  if (!atual && grupoId) {
    const grupo = UUID.test(grupoId) ? await repo.buscarMomento(grupoId) : null;
    if (!grupo || grupo.titulo === null) return { ok: false, erro: "Esse grupo não existe mais. Recarregue a página." };
  }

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
    // Sem miniatura a história mostra a foto inteira, então uma falha aqui não impede salvar.
    await subirMiniatura(fotoNova, dados.get("mini")).catch((erro) => {
      console.error("[admin] falha ao subir miniatura:", erro instanceof Error ? erro.message : erro);
    });
  }

  const arquivoFinal = fotoNova ?? (removerFoto ? null : (atual?.arquivo ?? null));
  if (!texto && !arquivoFinal) return { ok: false, erro: "Coloque uma foto, um texto ou os dois." };

  const registro = { texto: texto || null, arquivo: arquivoFinal, alt: arquivoFinal ? alt || null : null };
  try {
    if (atual) await repo.editarMomento(atual.id, registro);
    else await repo.criarMomento(mes as Parameters<typeof repo.criarMomento>[0], registro, grupoId || undefined);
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

/** Cria a miniatura de uma foto já enviada. Campos: arquivo (nome da foto), mini. */
export async function salvarMiniatura(dados: FormData): Promise<Resultado> {
  await exigirAdmin();
  const arquivo = String(dados.get("arquivo") ?? "");
  if (!NOME_VALIDO.test(arquivo)) return { ok: false, erro: "Foto inválida." };
  try {
    await subirMiniatura(arquivo, dados.get("mini"));
  } catch (erro) {
    console.error("[admin] falha ao criar miniatura:", erro instanceof Error ? erro.message : erro);
    return { ok: false, erro: "Não consegui criar a miniatura." };
  }
  return { ok: true };
}

async function subirMiniatura(nome: string, mini: FormDataEntryValue | null) {
  if (!(mini instanceof File) || mini.size === 0 || mini.size > FOTO_MAX_BYTES) throw new Error("Miniatura inválida");
  const bytes = new Uint8Array(await mini.arrayBuffer());
  const extensao = extensaoDaFoto(bytes);
  if (!extensao) throw new Error("Formato de miniatura não reconhecido");
  await salvarFoto(nome, bytes, extensao === "webp" ? "image/webp" : "image/jpeg", true);
}

export async function apagarMomento(id: string): Promise<Resultado> {
  await exigirAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Momento inválido." };
  const atual = await repo.buscarMomento(id);
  if (!atual) {
    refresh();
    return { ok: true };
  }
  if (atual.titulo !== null) return { ok: false, erro: "Isso é um grupo. Use apagar grupo." };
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

const TITULO_GRUPO_MAX = 80;

/** Cria (com `mes`) ou renomeia (com `id`) um grupo. */
export async function salvarGrupo(dados: { id?: string; mes?: string; titulo: string }): Promise<Resultado> {
  await exigirAdmin();
  if (!bancoConfigurado()) return { ok: false, erro: "Banco não configurado neste ambiente." };
  const titulo = String(dados.titulo ?? "").trim();
  if (!titulo) return { ok: false, erro: "Dê um título ao grupo." };
  if (titulo.length > TITULO_GRUPO_MAX) return { ok: false, erro: `O título passou de ${TITULO_GRUPO_MAX} caracteres.` };

  if (dados.id) {
    if (!UUID.test(dados.id)) return { ok: false, erro: "Grupo inválido." };
    await repo.renomearGrupo(dados.id, titulo);
  } else {
    if (!mesValido(String(dados.mes))) return { ok: false, erro: "Mês inválido." };
    await repo.criarGrupo(dados.mes as Parameters<typeof repo.criarGrupo>[0], titulo);
  }
  refresh();
  return { ok: true };
}

/** Apaga só o grupo: os momentos dele voltam soltos para o mês. Nenhuma foto é apagada. */
export async function apagarGrupo(id: string): Promise<Resultado> {
  await exigirAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Grupo inválido." };
  await repo.apagarGrupo(id);
  refresh();
  return { ok: true };
}

/** `grupoId` vazio tira o momento do grupo. */
export async function moverParaGrupo(id: string, grupoId: string): Promise<Resultado> {
  await exigirAdmin();
  if (!UUID.test(id) || (grupoId && !UUID.test(grupoId))) return { ok: false, erro: "Pedido inválido." };
  const feito = await repo.moverParaGrupo(id, grupoId || null);
  if (!feito) return { ok: false, erro: "Não deu para mover: o grupo precisa ser do mesmo mês." };
  refresh();
  return { ok: true };
}

export async function moverParaMes(id: string, mes: string): Promise<Resultado> {
  await exigirAdmin();
  if (!UUID.test(id) || !mesValido(mes)) return { ok: false, erro: "Pedido inválido." };
  const feito = await repo.moverParaMes(id, mes);
  if (!feito) {
    refresh();
    return { ok: false, erro: "Esse item não existe mais. Recarregue a página." };
  }
  refresh();
  const titulo = MESES.find((m) => m.id === mes)?.titulo ?? mes;
  return { ok: true, aviso: `Movido para ${titulo}, no fim do mês.` };
}

/** Uma foto órfã no storage não quebra nada; não vale falhar a ação por isso. */
async function apagarFotoSemFalhar(nome: string) {
  try {
    await apagarFoto(nome);
  } catch (erro) {
    console.error("[admin] foto não apagada do storage:", nome, erro instanceof Error ? erro.message : erro);
  }
}
