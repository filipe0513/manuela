"use server";

import { concederAcesso, senhaConfere } from "@/lib/acesso";
import { normalizarSenha, obterSenha } from "@/lib/senha";

export type EstadoEntrada = { erro: string | null };

export async function entrar(_anterior: EstadoEntrada, dados: FormData): Promise<EstadoEntrada> {
  const digitada = normalizarSenha(String(dados.get("senha") ?? ""));
  // Pausa pequena para desencorajar tentativas em sequência.
  await new Promise((resolver) => setTimeout(resolver, 500));

  if (!senhaConfere(digitada, await obterSenha())) {
    return { erro: "Essa não é a senha. É o meu aniversário: dia e mês, assim, 10/12." };
  }
  // Gravar o cookie já faz a página atual ser renderizada de novo, agora liberada.
  await concederAcesso();
  return { erro: null };
}
