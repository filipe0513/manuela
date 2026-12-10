import { readFile } from "node:fs/promises";
import path from "node:path";
import { temAcesso } from "@/lib/acesso";

const TIPOS: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

/**
 * Entrega as fotos só para quem já passou pela senha.
 * Por enquanto lê de content/fotos (pasta local, fora do git);
 * depois troca para o storage privado.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ arquivo: string }> }) {
  if (!(await temAcesso())) return new Response("Acesso negado", { status: 401 });

  const { arquivo } = await ctx.params;
  const tipo = TIPOS[path.extname(arquivo).toLowerCase()];
  if (!tipo || !/^[\w.-]+$/.test(arquivo) || arquivo.includes("..")) {
    return new Response("Não encontrado", { status: 404 });
  }

  try {
    const bytes = await readFile(path.join(process.cwd(), "content", "fotos", arquivo));
    return new Response(bytes, {
      headers: { "Content-Type": tipo, "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}
