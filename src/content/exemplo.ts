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
    itens:
      mes.id === "dezembro" || mes.id === "novembro"
        ? []
        : [
            {
              tipo: "momento",
              momento: {
                id: `${mes.id}-1`,
                texto: `Texto de exemplo de ${mes.titulo}, escrito na faixa da polaroid.`,
                foto: { arquivo: "", alt: `Foto de exemplo de ${mes.titulo}` },
              },
            },
            {
              tipo: "grupo",
              grupo: {
                id: `${mes.id}-grupo`,
                titulo: "Grupo de exemplo",
                momentos: [1, 2, 3, 4].map((n) => ({
                  id: `${mes.id}-g${n}`,
                  foto: { arquivo: "", alt: `Foto ${n} do grupo de exemplo de ${mes.titulo}` },
                  ...(n === 1 ? { texto: "Cada foto do grupo é uma polaroid." } : {}),
                })),
              },
            },
            { tipo: "momento", momento: { id: `${mes.id}-3`, texto: "Um momento só de texto também vira polaroid." } },
          ],
  })),
};
