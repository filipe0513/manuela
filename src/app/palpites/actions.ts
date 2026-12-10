"use server";

import { temAcesso } from "@/lib/acesso";
import { enviarEmail } from "@/lib/email";
import { emailDeConfirmacao } from "@/lib/emails/confirmacao";
import { calcularApuracao } from "@/lib/apuracao";
import { armazenamentoDisponivel, emailJaPalpitou, listarRespostas, salvarEnvio } from "@/lib/palpites-repo";
import { ERRO_EMAIL_EM_USO, OUTRO, PERGUNTAS, type Apuracao, type EnvioPalpites, type ResultadoEnvio } from "@/content/palpites";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Confere tudo no servidor: o que vem do navegador nunca é confiável. */
function validar(dados: unknown): EnvioPalpites | string {
  const d = dados as Partial<EnvioPalpites> | null;
  if (!d || typeof d !== "object") return "Envio inválido.";

  const nome = String(d.nome ?? "").trim().slice(0, 80);
  const email = String(d.email ?? "").trim().toLowerCase().slice(0, 120);
  if (nome.length < 2) return "Como eu te chamo? Escreva seu nome para eu saber quem palpitou.";
  // O e-mail é opcional: só serve para avisar do ranking. Se vier, tem que ser válido.
  if (email && !EMAIL.test(email)) return "Esse e-mail não parece certo. Pode deixar em branco, se preferir.";
  if (d.consentimento !== true) return "Preciso do seu OK para guardar seus dados.";

  const respostas: EnvioPalpites["respostas"] = {};
  for (const p of PERGUNTAS) {
    const r = d.respostas?.[p.id];
    if (!r || typeof r.escolha !== "string") return `Falta responder: ${p.tema}.`;
    if (r.escolha === OUTRO) {
      const outro = String(r.outro ?? "").trim().slice(0, 60);
      if (!p.aceitaOutro || outro.length < 1) return `Falta responder: ${p.tema}.`;
      respostas[p.id] = { escolha: OUTRO, outro };
    } else if (p.opcoes.includes(r.escolha)) {
      respostas[p.id] = { escolha: r.escolha };
    } else {
      return `Resposta inválida em ${p.tema}.`;
    }
  }
  return { nome, email, consentimento: true, respostas };
}

export async function enviarPalpites(dados: EnvioPalpites): Promise<ResultadoEnvio> {
  if (!(await temAcesso())) return { ok: false, erro: "Sessão expirada. Recarregue a página e entre de novo." };
  if (!armazenamentoDisponivel()) return { ok: false, erro: "Os palpites ainda não estão abertos. Volta daqui a pouco!" };

  const envio = validar(dados);
  if (typeof envio === "string") return { ok: false, erro: envio };

  let resultado: Awaited<ReturnType<typeof salvarEnvio>>;
  try {
    resultado = await salvarEnvio(envio);
  } catch (erro) {
    // Banco fora do ar, tabela ausente etc. Registra o motivo (sem dados da pessoa) e avisa com jeito.
    console.error("[palpites] falha ao guardar:", erro instanceof Error ? erro.message : "erro desconhecido");
    return { ok: false, erro: "Não consegui guardar seus palpites agora. Tente de novo em instantes." };
  }
  if (resultado === "duplicado") return { ok: false, erro: ERRO_EMAIL_EM_USO, emailEmUso: true };

  // O palpite já está guardado. A apuração e a confirmação são extras: se falharem, o envio continua valendo.
  let apuracao: Apuracao | null = null;
  try {
    apuracao = calcularApuracao(await listarRespostas());
  } catch (erro) {
    console.error("[palpites] falha ao apurar:", erro instanceof Error ? erro.message : "erro desconhecido");
  }

  if (envio.email) await enviarEmail(emailDeConfirmacao(envio));
  return { ok: true, apuracao };
}

/**
 * Confere o e-mail logo no primeiro passo, para ninguém responder as 7 perguntas e só então descobrir
 * que o e-mail já foi usado. Se não der para conferir, deixa passar: o envio final barra de qualquer jeito.
 */
export async function verificarEmail(email: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  const limpo = String(email ?? "").trim().toLowerCase().slice(0, 120);
  if (!limpo || !EMAIL.test(limpo)) return { ok: true };
  if (!(await temAcesso()) || !armazenamentoDisponivel()) return { ok: true };
  try {
    if (await emailJaPalpitou(limpo)) return { ok: false, erro: ERRO_EMAIL_EM_USO };
  } catch (erro) {
    console.error("[palpites] falha ao conferir e-mail:", erro instanceof Error ? erro.message : "erro desconhecido");
  }
  return { ok: true };
}
