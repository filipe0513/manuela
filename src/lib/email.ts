import "server-only";

export type Email = {
  para: string;
  assunto: string;
  html: string;
  texto: string;
};

export type ResultadoEmail = { enviado: true; id?: string } | { enviado: false; motivo: string };

const REMETENTE_PADRAO = "Manuela <manuela@manuelanasceu.com>";

/**
 * Envia um e-mail pelo Resend.
 *
 * - Sem RESEND_API_KEY (desenvolvimento): NÃO envia; imprime o e-mail no log do servidor.
 *   Assim dá para testar texto e fluxo sem risco de mandar mensagem a um convidado de verdade.
 * - Nunca lança: uma falha de e-mail não pode derrubar o que a pessoa fez (ex.: guardar palpites).
 *
 * Variáveis: RESEND_API_KEY, EMAIL_REMETENTE (opcional), EMAIL_RESPONDER_PARA (opcional).
 */
export async function enviarEmail(email: Email): Promise<ResultadoEmail> {
  const chave = process.env.RESEND_API_KEY;

  if (!chave) {
    console.log(
      `\n[email · modo log, sem RESEND_API_KEY] para: ${email.para}\nassunto: ${email.assunto}\n---\n${email.texto}\n---\n`,
    );
    return { enviado: false, motivo: "sem RESEND_API_KEY (modo log)" };
  }

  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_REMETENTE || REMETENTE_PADRAO,
        to: [email.para],
        subject: email.assunto,
        html: email.html,
        text: email.texto,
        ...(process.env.EMAIL_RESPONDER_PARA ? { reply_to: process.env.EMAIL_RESPONDER_PARA } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!resposta.ok) {
      const detalhe = (await resposta.text()).slice(0, 300);
      console.error(`[email] Resend respondeu ${resposta.status}: ${detalhe}`);
      return { enviado: false, motivo: `Resend ${resposta.status}` };
    }
    const dados = (await resposta.json()) as { id?: string };
    return { enviado: true, id: dados.id };
  } catch (erro) {
    console.error("[email] falha ao chamar o Resend:", erro instanceof Error ? erro.message : erro);
    return { enviado: false, motivo: "erro de rede ou tempo esgotado" };
  }
}
