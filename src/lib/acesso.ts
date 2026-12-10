import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { obterSenha } from "./senha";

const COOKIE = "manuela_acesso";
const DURACAO_SEGUNDOS = 60 * 60 * 24 * 30;

function segredo(): string {
  const valor = process.env.SESSION_SECRET;
  if (!valor || valor.length < 16) throw new Error("SESSION_SECRET ausente ou curta");
  return valor;
}

/**
 * A assinatura inclui a senha atual: trocar a senha invalida os cookies antigos
 * e a senha nunca viaja no cookie.
 */
function assinar(expira: number, senha: string): string {
  return createHmac("sha256", segredo()).update(`${expira}.${senha}`).digest("base64url");
}

function iguais(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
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
  return iguais(assinatura, assinar(expira, await obterSenha()));
}

export async function concederAcesso(): Promise<void> {
  await io();
  const expira = Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS;
  (await cookies()).set(COOKIE, `${expira}.${assinar(expira, await obterSenha())}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_SEGUNDOS,
  });
}
