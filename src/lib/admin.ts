import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { assinar, iguais } from "./assinatura";

const COOKIE = "manuela_admin";
const DURACAO_SEGUNDOS = 60 * 60 * 24 * 30;

/** Senha do painel (só o Filipe). Fica só na variável de ambiente, nunca no código nem no banco. */
function senhaAdmin(): string | null {
  const senha = process.env.ADMIN_PASSWORD ?? "";
  return senha.length >= 12 ? senha : null;
}

export function adminConfigurado(): boolean {
  return senhaAdmin() !== null;
}

/** Inclui a senha do admin: trocar ADMIN_PASSWORD derruba as sessões abertas. */
function assinarAdmin(expira: number, senha: string): string {
  return assinar(`admin.${expira}.${senha}`);
}

export function senhaAdminConfere(digitada: string): boolean {
  const senha = senhaAdmin();
  return senha !== null && iguais(digitada, senha);
}

export async function temAcessoAdmin(): Promise<boolean> {
  const senha = senhaAdmin();
  if (!senha) return false;
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return false;
  const [expiraTexto, assinatura] = valor.split(".");
  const expira = Number(expiraTexto);
  if (!assinatura || !Number.isFinite(expira)) return false;
  await io();
  if (expira < Date.now() / 1000) return false;
  return iguais(assinatura, assinarAdmin(expira, senha));
}

/** Chamar no início de TODA server action do admin: actions são endpoints públicos. */
export async function exigirAdmin(): Promise<void> {
  if (!(await temAcessoAdmin())) throw new Error("Acesso de admin necessário");
}

export async function concederAdmin(): Promise<void> {
  const senha = senhaAdmin();
  if (!senha) throw new Error("ADMIN_PASSWORD não configurada");
  await io();
  const expira = Math.floor(Date.now() / 1000) + DURACAO_SEGUNDOS;
  (await cookies()).set(COOKIE, `${expira}.${assinarAdmin(expira, senha)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURACAO_SEGUNDOS,
  });
}

export async function encerrarAdmin(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
