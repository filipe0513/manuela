/** Os 9 meses da história, fixos no código. O conteúdo de cada um vem do banco.
 * "emBreve" aparece enquanto o mês não tem nenhum momento. */
export const MESES = [
  { id: "abril", titulo: "Abril", emBreve: "Em breve…" },
  { id: "maio", titulo: "Maio", emBreve: "Em breve…" },
  { id: "junho", titulo: "Junho", emBreve: "Em breve…" },
  { id: "julho", titulo: "Julho", emBreve: "Em breve…" },
  { id: "agosto", titulo: "Agosto", emBreve: "Em breve…" },
  { id: "setembro", titulo: "Setembro", emBreve: "Em breve…" },
  { id: "outubro", titulo: "Outubro", emBreve: "Em breve…" },
  { id: "novembro", titulo: "Novembro", emBreve: "Em breve…" },
  { id: "dezembro", titulo: "Dezembro", emBreve: "Estamos chegando…" },
] as const satisfies ReadonlyArray<{ id: string; titulo: string; emBreve?: string }>;

export type IdMes = (typeof MESES)[number]["id"];

export function mesValido(id: string): id is IdMes {
  return MESES.some((m) => m.id === id);
}
