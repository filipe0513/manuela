import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function segredo(): string {
  const valor = process.env.SESSION_SECRET;
  if (!valor || valor.length < 16) throw new Error("SESSION_SECRET ausente ou curta");
  return valor;
}

/** HMAC-SHA256 com SESSION_SECRET, em base64url. Usado nos cookies do site e do admin. */
export function assinar(conteudo: string): string {
  return createHmac("sha256", segredo()).update(conteudo).digest("base64url");
}

/** Comparação em tempo constante. */
export function iguais(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
