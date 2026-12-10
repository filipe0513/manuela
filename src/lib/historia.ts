import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { historiaExemplo } from "@/content/exemplo";
import type { Historia } from "@/content/tipos";

/**
 * Lê content/historia.json (local, fora do git). Sem o arquivo, usa o exemplo
 * genérico. Depois isso passa a vir do banco, mantendo o mesmo formato.
 */
export async function carregarHistoria(): Promise<Historia> {
  try {
    const texto = await readFile(path.join(process.cwd(), "content", "historia.json"), "utf8");
    return JSON.parse(texto) as Historia;
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return historiaExemplo;
    throw erro;
  }
}
