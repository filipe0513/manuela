import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type postgres from "postgres";
import type { EnvioPalpites, Resposta } from "@/content/palpites";
import { bancoConfigurado, db } from "./db";

export type EnvioSalvo = EnvioPalpites & { criadoEm: string };

const ARQUIVO = path.join(process.cwd(), "content", "respostas.json");

/**
 * Armazenamento dos palpites.
 *
 * - Com DATABASE_URL: grava no Postgres (Supabase). É o caminho de produção.
 * - Sem DATABASE_URL, só em desenvolvimento: arquivo local em content/ (fora do git).
 * - Sem DATABASE_URL em produção: recusa o envio. Na Vercel o disco é descartável,
 *   e nunca podemos perder um palpite sem avisar.
 */
export function armazenamentoDisponivel(): boolean {
  return bancoConfigurado() || process.env.NODE_ENV !== "production";
}

export async function salvarEnvio(envio: EnvioPalpites): Promise<"ok" | "duplicado"> {
  if (bancoConfigurado()) return salvarNoBanco(envio);
  if (process.env.NODE_ENV === "production") throw new Error("Armazenamento de palpites não configurado");
  return salvarEmArquivo(envio);
}

async function salvarNoBanco(envio: EnvioPalpites): Promise<"ok" | "duplicado"> {
  const sql = db();
  // O índice único em lower(email) barra a repetição; sem e-mail (null) não há restrição.
  const linhas = await sql`
    insert into palpites_envios (nome, email, consentimento, respostas)
    values (
      ${envio.nome},
      ${envio.email || null},
      ${envio.consentimento},
      ${sql.json(envio.respostas as unknown as postgres.JSONValue)}
    )
    on conflict do nothing
    returning id`;
  return linhas.length === 1 ? "ok" : "duplicado";
}

async function salvarEmArquivo(envio: EnvioPalpites): Promise<"ok" | "duplicado"> {
  let existentes: EnvioSalvo[] = [];
  try {
    existentes = JSON.parse(await readFile(ARQUIVO, "utf8")) as EnvioSalvo[];
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "ENOENT") throw erro;
  }

  // Sem e-mail não há como reconhecer a mesma pessoa; só barramos repetição quando há e-mail.
  if (envio.email && existentes.some((e) => e.email.toLowerCase() === envio.email.toLowerCase())) return "duplicado";

  existentes.push({ ...envio, criadoEm: new Date().toISOString() });
  await mkdir(path.dirname(ARQUIVO), { recursive: true });
  await writeFile(ARQUIVO, JSON.stringify(existentes, null, 2));
  return "ok";
}

/** As respostas de todo mundo que já palpitou (sem nomes nem e-mails: só o que a apuração precisa). */
export async function listarRespostas(): Promise<Array<Record<string, Resposta>>> {
  if (bancoConfigurado()) {
    const linhas = await db()<{ respostas: Record<string, Resposta> }[]>`select respostas from palpites_envios`;
    return linhas.map((l) => l.respostas);
  }
  if (process.env.NODE_ENV === "production") throw new Error("Armazenamento de palpites não configurado");
  try {
    const todos = JSON.parse(await readFile(ARQUIVO, "utf8")) as EnvioSalvo[];
    return todos.map((e) => e.respostas);
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw erro;
  }
}

/** Esse e-mail já mandou palpites? (A comparação ignora maiúsculas, como o índice único do banco.) */
export async function emailJaPalpitou(email: string): Promise<boolean> {
  if (bancoConfigurado()) {
    const linhas = await db()`select 1 from palpites_envios where lower(email) = lower(${email}) limit 1`;
    return linhas.length > 0;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Armazenamento de palpites não configurado");
  try {
    const todos = JSON.parse(await readFile(ARQUIVO, "utf8")) as EnvioSalvo[];
    return todos.some((e) => e.email.toLowerCase() === email.toLowerCase());
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw erro;
  }
}
