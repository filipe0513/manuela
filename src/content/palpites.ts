/**
 * Perguntas do quiz M-A-N-U-E-L-A (texto revisado em docs/palpites.md).
 * Usado no cliente (telas) e no servidor (validação), por isso fica sem "server-only".
 */
export const OUTRO = "__outro__";

export type Pergunta = {
  id: string;
  letra: string;
  tema: string;
  /** Na 1ª pessoa, como se a Manuela falasse. */
  pergunta: string;
  opcoes: string[];
  /** Perguntas de texto aceitam "Outro…"; as de meses não. */
  aceitaOutro: boolean;
};

export const PERGUNTAS: Pergunta[] = [
  {
    id: "musica",
    letra: "M",
    tema: "Música",
    pergunta: "Qual vai ser a música mais tocada para eu dormir?",
    opcoes: ["Se esta rua fosse minha", "Alecrim dourado", "Galo da madrugada", "Bicho maluco beleza"],
    aceitaOutro: true,
  },
  {
    id: "apelido",
    letra: "A",
    tema: "Apelido",
    pergunta: "Qual apelido vai pegar para mim?",
    opcoes: ["Manu", "Manuzinha", "Manuzete", "Tatu", "Panela"],
    aceitaOutro: true,
  },
  {
    id: "comida",
    letra: "N",
    tema: "Nhac",
    pergunta: "Qual vai ser a primeira comida que eu vou amar?",
    opcoes: ["Banana", "Mamão", "Maçã", "Cuscuz"],
    aceitaOutro: true,
  },
  {
    id: "palavra",
    letra: "U",
    tema: "Uma palavrinha",
    pergunta: "Qual vai ser a minha primeira palavra?",
    opcoes: ["Mamãe", "Papai", "Lara", "Manu", "Pampão", "Não!"],
    aceitaOutro: true,
  },
  {
    id: "engatinhar",
    letra: "E",
    tema: "Engatinhar",
    pergunta: "Com quantos meses eu vou engatinhar?",
    opcoes: ["5", "6", "7", "8", "9", "Mais de 9", "Vou andar direto"],
    aceitaOutro: false,
  },
  {
    id: "lara",
    letra: "L",
    tema: "Lara",
    pergunta: "O que a Lara vai querer fazer sempre comigo?",
    opcoes: ["Abraçar", "Beijar", "Dar banho", "Trocar fralda", "Irritar"],
    aceitaOutro: true,
  },
  {
    id: "andar",
    letra: "A",
    tema: "Andar",
    pergunta: "Com quantos meses eu vou dar meus primeiros passos?",
    opcoes: ["8", "9", "10", "11", "12", "Mais de 12"],
    aceitaOutro: false,
  },
];

/** escolha = texto de uma das opções, ou OUTRO (e então `outro` traz o texto livre). */
export type Resposta = { escolha: string; outro?: string };

export type EnvioPalpites = {
  /** Como a pessoa quer ser chamada (ex.: "tio Fulano"). Aparece no ranking. */
  nome: string;
  /** Opcional: só para avisar do ranking. String vazia = não informado. */
  email: string;
  consentimento: boolean;
  respostas: Record<string, Resposta>;
};

/** Uma linha da apuração: quantas pessoas escolheram esta opção. */
export type OpcaoApurada = {
  /** A escolha como é guardada: o texto da opção, ou OUTRO (todas as respostas de texto livre somadas). */
  chave: string;
  rotulo: string;
  votos: number;
  /** 0 a 100, com decimais. Quem mostra arredonda. */
  percentual: number;
};

export type PerguntaApurada = { id: string; total: number; opcoes: OpcaoApurada[] };

/** Apuração dos palpites até agora, na ordem das perguntas. Só números: nunca nomes nem textos dos outros. */
export type Apuracao = { participantes: number; perguntas: PerguntaApurada[] };

export type ResultadoEnvio =
  | { ok: true; apuracao: Apuracao | null }
  /** emailEmUso: quem preencheu precisa voltar ao primeiro passo e trocar o e-mail. */
  | { ok: false; erro: string; emailEmUso?: boolean };

export const ERRO_EMAIL_EM_USO = "E-mail já em uso, use outro.";
