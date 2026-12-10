import { MESES } from "./meses";
import type { Historia } from "./tipos";

/**
 * Conteúdo genérico, só para desenvolver o layout e para os previews (sem banco).
 * A história de verdade fica no banco e é editada em /admin.
 * Foto com arquivo vazio vira um quadrado de exemplo, sem carregar imagem.
 */
export const historiaExemplo: Historia = {
  meses: MESES.map((mes) => ({
    id: mes.id,
    titulo: mes.titulo,
    emBreve: "emBreve" in mes ? mes.emBreve : undefined,
    momentos:
      mes.id === "dezembro" || mes.id === "novembro"
        ? []
        : [
            {
              id: `${mes.id}-1`,
              texto: `Texto de exemplo de ${mes.titulo}, escrito na faixa da polaroid.`,
              foto: { arquivo: "", alt: `Foto de exemplo de ${mes.titulo}` },
            },
            { id: `${mes.id}-2`, foto: { arquivo: "", alt: `Outra foto de exemplo de ${mes.titulo}` } },
            { id: `${mes.id}-3`, texto: "Um momento só de texto também vira polaroid." },
          ],
  })),
};
