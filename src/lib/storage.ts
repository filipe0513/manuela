import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Onde ficam as fotos da história.
 *
 * - Produção (SUPABASE_URL + SUPABASE_SECRET_KEY): bucket PRIVADO "historia" no Supabase Storage,
 *   acessado só pelo servidor. Quem vê a foto recebe uma URL assinada temporária.
 * - Desenvolvimento (sem essas variáveis): pasta local content/fotos (fora do git).
 * - Produção sem as variáveis: recusa. Na Vercel o disco é descartável.
 */
const BUCKET = "historia";
const PASTA_LOCAL = path.join(process.cwd(), "content", "fotos");
// Cada foto tem um nome único e nunca é sobrescrita, então o navegador pode guardá-la por dias.
const VALIDADE_URL_SEGUNDOS = 7 * 24 * 60 * 60;

/** Nomes são sempre gerados pelo servidor (uuid + extensão). Isso barra qualquer caminho estranho. */
export const NOME_VALIDO = /^[0-9a-f-]{36}\.(webp|jpg)$/;

type Supabase = { url: string; chave: string };

function supabase(): Supabase | null {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const chave = process.env.SUPABASE_SECRET_KEY;
  return url && chave ? { url, chave } : null;
}

export function storageDisponivel(): boolean {
  return Boolean(supabase()) || process.env.NODE_ENV !== "production";
}

/**
 * Chave nova (sb_secret_…) vai só no cabeçalho apikey; a chave antiga (service_role, um JWT)
 * também precisa ir no Authorization.
 */
function cabecalhos({ chave }: Supabase): Record<string, string> {
  return chave.startsWith("eyJ") ? { apikey: chave, Authorization: `Bearer ${chave}` } : { apikey: chave };
}

function conferirNome(nome: string) {
  if (!NOME_VALIDO.test(nome)) throw new Error("Nome de foto inválido");
}

/** A miniatura (usada na história) tem o mesmo nome da foto, na pasta mini/. */
function caminho(nome: string, mini: boolean): string {
  conferirNome(nome);
  return mini ? `mini/${nome}` : nome;
}

export async function salvarFoto(nome: string, bytes: Uint8Array, tipo: string, mini = false): Promise<void> {
  const objeto = caminho(nome, mini);
  const s = supabase();
  if (!s) {
    if (process.env.NODE_ENV === "production") throw new Error("Storage de fotos não configurado");
    await mkdir(path.dirname(path.join(PASTA_LOCAL, objeto)), { recursive: true });
    await writeFile(path.join(PASTA_LOCAL, objeto), bytes);
    return;
  }
  const resposta = await fetch(`${s.url}/storage/v1/object/${BUCKET}/${objeto}`, {
    method: "POST",
    // x-upsert: gerar de novo uma miniatura substitui a anterior.
    headers: { ...cabecalhos(s), "Content-Type": tipo, "Cache-Control": "max-age=31536000", "x-upsert": "true" },
    body: Buffer.from(bytes),
  });
  if (!resposta.ok) throw new Error(`Falha ao subir foto (${resposta.status})`);
}

/** Apaga a foto e a miniatura dela. */
export async function apagarFoto(nome: string): Promise<void> {
  await apagarObjeto(caminho(nome, true));
  await apagarObjeto(caminho(nome, false));
}

async function apagarObjeto(objeto: string): Promise<void> {
  const s = supabase();
  if (!s) {
    await unlink(path.join(PASTA_LOCAL, objeto)).catch((erro: NodeJS.ErrnoException) => {
      if (erro.code !== "ENOENT") throw erro;
    });
    return;
  }
  const resposta = await fetch(`${s.url}/storage/v1/object/${BUCKET}/${objeto}`, {
    method: "DELETE",
    headers: cabecalhos(s),
  });
  // O Supabase responde 400 (e não 404) para objeto que não existe: foto antiga, sem miniatura.
  if (!resposta.ok && resposta.status !== 404 && !(await resposta.text()).includes("not_found")) {
    throw new Error(`Falha ao apagar foto (${resposta.status})`);
  }
}

/** Produção: URL assinada (válida por 7 dias). Desenvolvimento: null, e a rota lê do disco com lerFotoLocal. */
export async function urlAssinada(nome: string, mini = false): Promise<string | null> {
  const objeto = caminho(nome, mini);
  const s = supabase();
  if (!s) return null;
  const resposta = await fetch(`${s.url}/storage/v1/object/sign/${BUCKET}/${objeto}`, {
    method: "POST",
    headers: { ...cabecalhos(s), "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: VALIDADE_URL_SEGUNDOS }),
  });
  if (!resposta.ok) throw new Error(`Falha ao assinar foto (${resposta.status})`);
  const { signedURL } = (await resposta.json()) as { signedURL: string };
  return `${s.url}/storage/v1${signedURL}`;
}

export async function lerFotoLocal(nome: string, mini = false): Promise<Buffer> {
  return readFile(path.join(PASTA_LOCAL, caminho(nome, mini)));
}

/** Segundos que o navegador pode reaproveitar o redirecionamento (menos que a validade da URL). */
export const CACHE_REDIRECIONAMENTO = VALIDADE_URL_SEGUNDOS - 24 * 60 * 60;
