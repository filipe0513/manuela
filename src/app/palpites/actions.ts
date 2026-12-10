"use server";

import { temAcesso } from "@/lib/acesso";
import { enviarEmail } from "@/lib/email";
import { emailDeConfirmacao } from "@/lib/emails/confirmacao";
import { armazenamentoDisponivel, salvarEnvio } from "@/lib/palpites-repo";
import { OUTRO, PERGUNTAS, type EnvioPalpites, type ResultadoEnvio } from "@/content/palpites";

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
  if (resultado === "duplicado") return { ok: false, erro: "Esse e-mail já mandou palpites. Cada pessoa palpita uma vez." };

  // O palpite já está guardado. A confirmação é um extra: se o e-mail falhar, o envio continua valendo.
  if (envio.email) await enviarEmail(emailDeConfirmacao(envio));
  return { ok: true };
}
