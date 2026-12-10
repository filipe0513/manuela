import type { Resposta } from "@/content/palpites";

/**
 * O site não tem login: para destacar "seu palpite" na página de apuração,
 * o navegador guarda as respostas de quem palpitou (só neste aparelho).
 */
const CHAVE = "manuela_meus_palpites";

export type MeusPalpites = Record<string, Resposta>;

export function guardarMeusPalpites(respostas: MeusPalpites): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(respostas));
  } catch {
    // Navegação privada ou armazenamento bloqueado: só perde o destaque.
  }
}

/** Para useSyncExternalStore: avisa quando outra aba mexe no armazenamento. */
export function assinarMeusPalpites(aviso: () => void): () => void {
  window.addEventListener("storage", aviso);
  return () => window.removeEventListener("storage", aviso);
}

export function lerMeusPalpitesBruto(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

export function interpretarMeusPalpites(bruto: string | null): MeusPalpites | null {
  if (!bruto) return null;
  try {
    const valor = JSON.parse(bruto) as unknown;
    return valor && typeof valor === "object" ? (valor as MeusPalpites) : null;
  } catch {
    return null;
  }
}
