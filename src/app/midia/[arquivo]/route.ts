import { temAcesso } from "@/lib/acesso";
import { temAcessoAdmin } from "@/lib/admin";
import { CACHE_REDIRECIONAMENTO, lerFotoLocal, NOME_VALIDO, urlAssinada } from "@/lib/storage";

const TIPOS: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg" };

/** Quando falta a miniatura vai a foto inteira, por pouco tempo: a miniatura pode ser criada depois. */
const CACHE_SEM_MINIATURA = 5 * 60;

/**
 * Entrega as fotos só para quem já passou pela senha do site (ou está no painel admin).
 * Produção: redireciona para uma URL assinada temporária do Supabase Storage,
 * então a foto não passa pela função da Vercel. Desenvolvimento: lê de content/fotos.
 * Com ?mini vai a versão pequena.
 */
export async function GET(req: Request, ctx: RouteContext<"/midia/[arquivo]">) {
  if (!(await temAcesso()) && !(await temAcessoAdmin())) return new Response("Acesso negado", { status: 401 });

  const { arquivo } = await ctx.params;
  if (!NOME_VALIDO.test(arquivo)) return new Response("Não encontrado", { status: 404 });

  const mini = new URL(req.url).searchParams.has("mini");
  if (mini) {
    try {
      return await entregar(arquivo, true, CACHE_REDIRECIONAMENTO);
    } catch {
      // Foto anterior às miniaturas: segue para a inteira.
    }
  }
  try {
    return await entregar(arquivo, false, mini ? CACHE_SEM_MINIATURA : CACHE_REDIRECIONAMENTO);
  } catch {
    return new Response("Não encontrado", { status: 404 });
  }
}

async function entregar(arquivo: string, mini: boolean, cache: number): Promise<Response> {
  const url = await urlAssinada(arquivo, mini);
  if (url) {
    return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": `private, max-age=${cache}` } });
  }
  const bytes = await lerFotoLocal(arquivo, mini);
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": TIPOS[arquivo.split(".").pop()!], "Cache-Control": `private, max-age=${Math.min(cache, 3600)}` },
  });
}
