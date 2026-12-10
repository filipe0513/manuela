import type { Historia } from "./tipos";

/**
 * Conteúdo genérico, só para desenvolver o layout.
 * A história de verdade fica em content/historia.json (pasta fora do git).
 */
const nomes = [
  ["abril", "Abril"],
  ["maio", "Maio"],
  ["junho", "Junho"],
  ["julho", "Julho"],
  ["agosto", "Agosto"],
  ["setembro", "Setembro"],
  ["outubro", "Outubro"],
  ["novembro", "Novembro"],
  ["dezembro", "Dezembro"],
] as const;

export const historiaExemplo: Historia = {
  meses: nomes.map(([id, titulo]) => ({
    id,
    titulo,
    ...(id === "dezembro"
      ? { emBreve: "Estamos chegando…", blocos: [] }
      : {
          blocos: [
            { tipo: "texto" as const, texto: `Texto de exemplo de ${titulo}. Aqui entra a história do mês.` },
            { tipo: "texto" as const, texto: "Cada mês aceita quantos textos e fotos forem necessários, em qualquer ordem." },
          ],
        }),
  })),
};
