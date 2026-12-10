import { temAcesso } from "@/lib/acesso";
import { temAcessoAdmin } from "@/lib/admin";
import { CACHE_REDIRECIONAMENTO, lerFotoLocal, NOME_VALIDO, urlAssinada } from "@/lib/storage";

const TIPOS: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg" };

/**
 * Entrega as fotos só para quem já passou pela senha do site (ou está no painel admin).
 * Produção: redireciona para uma URL assinada do Supabase Storage, de curta duração,
 * então a foto não passa pela função da Vercel. Desenvolvimento: lê de content/fotos.
 */
export async function GET(_req: Request, ctx: RouteContext<"/midia/[arquivo]">) {
  if (!(await temAcesso()) && !(await temAcessoAdmin())) return new Response("Acesso negado", { status: 401 });

  const { arquivo } = await ctx.params;
  if (!NOME_VALIDO.test(arquivo)) return new Response("Não encontrado", { status: 404 });

  try {
    const url = await urlAssinada(arquivo);
    if (url) {
      return new Response(null, {
        status: 302,
        headers: { Location: url, "Cache-Control": `private, max-age=${CACHE_REDIRECIONAMENTO}` },
      });
    }
    const bytes = await lerFotoLocal(arquivo);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": TIPOS[arquivo.split(".").pop()!], "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}
