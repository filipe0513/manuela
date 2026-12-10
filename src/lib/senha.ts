import "server-only";

/** Deixa só os dígitos: "10/12", "10 12" e "1012" viram "1012". */
export function normalizarSenha(texto: string): string {
  return texto.replace(/\D/g, "");
}

/**
 * Senha atual do site (só dígitos).
 * Hoje vem da variável de ambiente; quando o banco entrar, é só trocar aqui
 * para ler a senha que o painel admin edita. O resto do código não muda.
 */
export async function obterSenha(): Promise<string> {
  const senha = normalizarSenha(process.env.SITE_PASSWORD ?? "");
  if (!senha) throw new Error("SITE_PASSWORD não configurada");
  return senha;
}
