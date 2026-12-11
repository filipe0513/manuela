import "server-only";
import { historiaExemplo } from "@/content/exemplo";
import { MESES } from "@/content/meses";
import type { Historia, Item, Momento } from "@/content/tipos";
import { bancoConfigurado } from "./db";
import { listarMomentos, type LinhaMomento } from "./historia-repo";

export function paraMomento(linha: LinhaMomento, tituloMes: string): Momento {
  return {
    id: linha.id,
    ...(linha.texto ? { texto: linha.texto } : {}),
    ...(linha.arquivo ? { foto: { arquivo: linha.arquivo, alt: linha.alt || `Foto de ${tituloMes}` } } : {}),
  };
}

/** Monta a sequência de um mês (soltos e grupos) a partir das linhas dele, que vêm ordenadas. */
export function paraItens(linhasDoMes: LinhaMomento[], tituloMes: string): Item[] {
  const soltas = linhasDoMes.filter((l) => !l.grupo_id);
  return soltas.map((linha): Item => {
    if (linha.titulo === null) return { tipo: "momento", momento: paraMomento(linha, tituloMes) };
    const momentos = linhasDoMes.filter((l) => l.grupo_id === linha.id).map((l) => paraMomento(l, tituloMes));
    return { tipo: "grupo", grupo: { id: linha.id, titulo: linha.titulo, momentos } };
  });
}

/** Sem a noção de grupo: os momentos de cada grupo aparecem no lugar dele. */
export function achatar(itens: Item[]): Momento[] {
  return itens.flatMap((item) => (item.tipo === "momento" ? [item.momento] : item.grupo.momentos));
}

/**
 * A história vem do banco (editada em /admin). Sem banco (previews da dev), mostra o exemplo genérico.
 * Os meses são fixos no código; só os momentos vêm do banco.
 */
export async function carregarHistoria(): Promise<Historia> {
  if (!bancoConfigurado()) return historiaExemplo;

  const linhas = await listarMomentos();
  return {
    meses: MESES.map((mes) => ({
      id: mes.id,
      titulo: mes.titulo,
      emBreve: "emBreve" in mes ? mes.emBreve : undefined,
      // Por enquanto o site mostra os momentos dos grupos soltos, em ordem; o carrossel vem depois.
      momentos: achatar(paraItens(linhas.filter((l) => l.mes === mes.id), mes.titulo)),
    })),
  };
}
