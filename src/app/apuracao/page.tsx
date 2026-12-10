import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApuracaoPalpites } from "@/components/ApuracaoPalpites";
import { Entrada } from "@/components/Entrada";
import { temAcesso } from "@/lib/acesso";
import { calcularApuracao } from "@/lib/apuracao";
import { armazenamentoDisponivel, listarRespostas } from "@/lib/palpites-repo";

export const metadata: Metadata = { title: "Apuração · Manuela" };

export default function Page() {
  // Ler o cookie e o banco são leituras da requisição: ficam atrás de um <Suspense>.
  return (
    <Suspense fallback={<main className="carregando" aria-busy="true" />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  if (!(await temAcesso())) return <Entrada />;

  let apuracao: Awaited<ReturnType<typeof montar>> = null;
  if (armazenamentoDisponivel()) apuracao = await montar();

  return (
    <main className="apuracao-pagina">
      <h1 className="apuracao-pagina__nome">Manuela</h1>
      {apuracao ? (
        <ApuracaoPalpites apuracao={apuracao} atualizavel />
      ) : (
        <p className="quiz__texto">Não consegui carregar a apuração agora. Tente de novo daqui a pouco.</p>
      )}
      <Link href="/" className="apuracao-pagina__voltar">
        ← voltar para a história
      </Link>
    </main>
  );
}

async function montar() {
  try {
    return calcularApuracao(await listarRespostas());
  } catch (erro) {
    console.error("[apuracao] falha ao apurar:", erro instanceof Error ? erro.message : "erro desconhecido");
    return null;
  }
}
