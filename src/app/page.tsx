import { Suspense } from "react";
import { Entrada } from "@/components/Entrada";
import { Historia } from "@/components/Historia";
import { temAcesso } from "@/lib/acesso";
import { carregarHistoria } from "@/lib/historia";

export default function Page() {
  // Ler o cookie é uma leitura da requisição, então fica atrás de um <Suspense>.
  return (
    <Suspense fallback={<main className="carregando" aria-busy="true" />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  if (!(await temAcesso())) return <Entrada />;
  return <Historia historia={await carregarHistoria()} />;
}
