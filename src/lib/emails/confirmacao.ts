import { OUTRO, PERGUNTAS, type EnvioPalpites } from "@/content/palpites";
import type { Email } from "../email";
import { URL_APURACAO } from "../site";

/** Tudo que a pessoa digitou (nome, "Outro…") entra no HTML: precisa ser escapado. */
function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function respostaEmTexto(envio: EnvioPalpites, id: string): string {
  const r = envio.respostas[id];
  return r?.escolha === OUTRO ? (r.outro ?? "") : (r?.escolha ?? "");
}

/** E-mail enviado logo depois dos palpites, só para quem deixou e-mail. */
export function emailDeConfirmacao(envio: EnvioPalpites): Email {
  const linhas = PERGUNTAS.map((p) => ({ tema: p.tema, resposta: respostaEmTexto(envio, p.id) }));
  const podeResponder = Boolean(process.env.EMAIL_RESPONDER_PARA);

  const rodape = podeResponder
    ? "Você recebeu este e-mail porque deixou seu endereço nos palpites da Manuela. Se não foi você ou quiser parar de receber, é só responder esta mensagem."
    : "Você recebeu este e-mail porque deixou seu endereço nos palpites da Manuela.";

  const texto = [
    `Oi, ${envio.nome}!`,
    "",
    "Recebi os seus palpites sobre mim. Olha só o que você apostou:",
    "",
    ...linhas.map((l) => `- ${l.tema}: ${l.resposta}`),
    "",
    "Conforme cada coisa acontecer, eu te aviso por aqui com o ranking de quem acertou.",
    "",
    "Quer ver como o pessoal está palpitando? A apuração (com os palpites de todo mundo, sem nomes) é atualizada a cada novo palpite:",
    URL_APURACAO,
    "A senha é a mesma do site: o meu aniversário.",
    "",
    "Obrigada pela visita!",
    "Manuela",
    "",
    rodape,
  ].join("\n");

  const itens = linhas
    .map(
      (l) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #f1e3d8;color:#8a7268;font-size:15px">${escapar(l.tema)}</td>` +
        `<td style="padding:8px 0;border-bottom:1px solid #f1e3d8;text-align:right;font-weight:600;font-size:15px">${escapar(l.resposta)}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f6e6dc;padding:24px 12px;font-family:Georgia,'Times New Roman',serif;color:#4a3730">
  <div style="max-width:520px;margin:0 auto;background:#fbf5ee;border-radius:20px;padding:32px 28px">
    <p style="margin:0 0 4px;font-size:44px;line-height:1;font-style:italic;color:#c4352b">Manuela</p>
    <p style="margin:0 0 24px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8a7268">Seus palpites chegaram</p>
    <p style="margin:0 0 12px;font-family:Arial,sans-serif;font-size:16px;line-height:1.6">Oi, <strong>${escapar(envio.nome)}</strong>!</p>
    <p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:16px;line-height:1.6">Recebi os seus palpites sobre mim. Olha só o que você apostou:</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-family:Arial,sans-serif">${itens}</table>
    <p style="margin:24px 0 0;font-family:Arial,sans-serif;font-size:16px;line-height:1.6">Conforme cada coisa acontecer, eu te aviso por aqui com o ranking de quem acertou.</p>
    <p style="margin:24px 0 12px;font-family:Arial,sans-serif;font-size:16px;line-height:1.6">Quer ver como o pessoal está palpitando? A apuração mostra os palpites de todo mundo, sem nomes, e muda a cada novo palpite.</p>
    <p style="margin:0 0 8px"><a href="${URL_APURACAO}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#b02f26;color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;text-decoration:none">Ver a apuração</a></p>
    <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#8a7268">A senha é a mesma do site: o meu aniversário.</p>
    <p style="margin:24px 0 0;font-size:18px;font-style:italic">Obrigada pela visita!</p>
    <p style="margin:0;font-size:30px;font-style:italic;color:#c4352b">Manuela</p>
  </div>
  <p style="max-width:520px;margin:16px auto 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#8a7268;text-align:center">${escapar(rodape)}</p>
</body></html>`;

  return { para: envio.email, assunto: "Seus palpites sobre a Manuela chegaram", html, texto };
}
