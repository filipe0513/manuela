import "server-only";
import { historiaExemplo } from "@/content/exemplo";
import { MESES } from "@/content/meses";
import type { Historia, Momento } from "@/content/tipos";
import { bancoConfigurado } from "./db";
import { listarMomentos, type LinhaMomento } from "./historia-repo";

export function paraMomento(linha: LinhaMomento, tituloMes: string): Momento {
  return {
    id: linha.id,
    ...(linha.texto ? { texto: linha.texto } : {}),
    ...(linha.arquivo ? { foto: { arquivo: linha.arquivo, alt: linha.alt || `Foto de ${tituloMes}` } } : {}),
  };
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
      momentos: linhas.filter((l) => l.mes === mes.id).map((l) => paraMomento(l, mes.titulo)),
    })),
  };
}
