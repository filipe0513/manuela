import "server-only";
import { bancoConfigurado, db } from "./db";

/** Deixa só os dígitos: "10/12", "10 12" e "1012" viram "1012". */
export function normalizarSenha(texto: string): string {
  return texto.replace(/\D/g, "");
}

const CHAVE = "senha_site";

/**
 * Senha atual do site (só dígitos).
 * Vale a que foi salva no painel admin (banco); enquanto não houver uma, a variável SITE_PASSWORD.
 * Sem cache: a troca vale na hora.
 */
export async function obterSenha(): Promise<string> {
  const senha = (await senhaDoBanco()) ?? normalizarSenha(process.env.SITE_PASSWORD ?? "");
  if (!senha) throw new Error("SITE_PASSWORD não configurada");
  return senha;
}

async function senhaDoBanco(): Promise<string | null> {
  if (!bancoConfigurado()) return null;
  try {
    const [linha] = await db()<{ valor: string }[]>`select valor from config where chave = ${CHAVE}`;
    return linha?.valor ?? null;
  } catch (erro) {
    // 42P01: a tabela ainda não existe. Outros erros sobem, para a senha antiga não voltar a valer.
    if ((erro as { code?: string }).code === "42P01") return null;
    throw erro;
  }
}

/** Quatro dígitos que formam um dia e um mês que existem (29/02 vale). */
export function senhaValida(senha: string): boolean {
  if (!/^\d{4}$/.test(senha)) return false;
  const dia = Number(senha.slice(0, 2));
  const mes = Number(senha.slice(2));
  const diasNoMes = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasNoMes[mes - 1];
}

export async function salvarSenha(senha: string): Promise<void> {
  await db()`
    insert into config (chave, valor) values (${CHAVE}, ${senha})
    on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()`;
}
