import { OUTRO, PERGUNTAS, type Apuracao, type OpcaoApurada, type Resposta } from "@/content/palpites";

const ROTULO_OUTRO = "Outro…";

/**
 * Conta os votos de cada opção, pergunta por pergunta.
 *
 * - Mantém a ordem das perguntas; dentro de cada uma, ordena pelas opções mais votadas.
 *   Empate fica na ordem original das opções ("Outro…" por último).
 * - Respostas em texto livre ("Outro…") entram somadas numa linha só: o texto de uma pessoa
 *   nunca aparece para as outras.
 * - Quem é "eu" não entra aqui: o destaque do próprio palpite é feito na tela.
 */
export function calcularApuracao(todas: Array<Record<string, Resposta>>): Apuracao {
  return {
    participantes: todas.length,
    perguntas: PERGUNTAS.map((pergunta) => {
      const rotulos = pergunta.aceitaOutro ? [...pergunta.opcoes, OUTRO] : pergunta.opcoes;
      const votos = new Map<string, number>(rotulos.map((r) => [r, 0]));
      for (const respostas of todas) {
        const escolha = respostas[pergunta.id]?.escolha;
        // Uma resposta antiga de uma opção que não existe mais não conta.
        if (escolha !== undefined && votos.has(escolha)) votos.set(escolha, (votos.get(escolha) ?? 0) + 1);
      }
      const total = [...votos.values()].reduce((soma, v) => soma + v, 0);

      const opcoes: OpcaoApurada[] = rotulos
        .map((chave) => {
          const n = votos.get(chave) ?? 0;
          return {
            chave,
            rotulo: chave === OUTRO ? ROTULO_OUTRO : chave,
            votos: n,
            percentual: total > 0 ? (n / total) * 100 : 0,
          };
        })
        // sort é estável: o empate mantém a ordem original das opções.
        .sort((a, b) => b.votos - a.votos);

      return { id: pergunta.id, total, opcoes };
    }),
  };
}
