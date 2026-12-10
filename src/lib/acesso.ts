import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { assinar, iguais } from "./assinatura";
import { obterSenha } from "./senha";

const COOKIE = "manuela_acesso";
const DURACAO_SEGUNDOS = 60 * 60 * 24 * 30;

/**
 * A assinatura inclui a senha atual: trocar a senha invalida os cookies antigos
 * e a senha nunca viaja no cookie.
 */
function assinarAcesso(expira: number, senha: string): string {
  return assinar(`${expira}.${senha}`);
}

export function senhaConfere(digitada: string, real: string): boolean {
  return iguais(digitada, real);
}

export async function temAcesso(): Promise<boolean> {
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return false;
  const [expiraTexto, assinatura] = valor.split(".");
  const expira = Number(expiraTexto);
  if (!assinatura || !Number.isFinite(expira)) return false;
  await io(); // a hora atual só pode ser lida em tempo de requisição, nunca no pré-render
  if (expira < Date.now() / 1000) return false;
  return iguais(assinatura, assinarAcesso(expira, await obterSenha()));
}

export async function concederAcesso(): Promise<void> {
  await io();
  const expira = Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS;
  (await cookies()).set(COOKIE, `${expira}.${assinarAcesso(expira, await obterSenha())}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SEGUNDOS,
  });
}
