import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { EnvioPalpites } from "@/content/palpites";

export type EnvioSalvo = EnvioPalpites & { criadoEm: string };

const ARQUIVO = path.join(process.cwd(), "content", "respostas.json");

/**
 * Armazenamento dos palpites.
 *
 * Hoje só existe o modo de desenvolvimento (arquivo local em content/, fora do git).
 * Na Vercel o disco é descartável, então em produção NÃO gravamos em arquivo:
 * recusamos o envio até o banco (Neon) ser ligado aqui, para nunca perder um palpite.
 */
export function armazenamentoDisponivel(): boolean {
  return process.env.NODE_ENV !== "production";
}

export async function salvarEnvio(envio: EnvioPalpites): Promise<"ok" | "duplicado"> {
  if (!armazenamentoDisponivel()) throw new Error("Armazenamento de palpites não configurado");

  let existentes: EnvioSalvo[] = [];
  try {
    existentes = JSON.parse(await readFile(ARQUIVO, "utf8")) as EnvioSalvo[];
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== "ENOENT") throw erro;
  }

  // Sem e-mail não há como reconhecer a mesma pessoa; só barramos repetição quando há e-mail.
  if (envio.email && existentes.some((e) => e.email === envio.email)) return "duplicado";

  existentes.push({ ...envio, criadoEm: new Date().toISOString() });
  await mkdir(path.dirname(ARQUIVO), { recursive: true });
  await writeFile(ARQUIVO, JSON.stringify(existentes, null, 2));
  return "ok";
}
