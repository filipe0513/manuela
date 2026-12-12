import type { Metadata } from "next";
import { Suspense } from "react";
import { EntradaAdmin } from "@/components/admin/EntradaAdmin";
import { PainelAdmin } from "@/components/admin/PainelAdmin";
import { MESES } from "@/content/meses";
import { adminConfigurado, temAcessoAdmin } from "@/lib/admin";
import { bancoConfigurado } from "@/lib/db";
import { paraItens } from "@/lib/historia";
import { listarMomentos } from "@/lib/historia-repo";
import { obterSenha } from "@/lib/senha";

export const metadata: Metadata = { title: "Admin · Manuela" };

export default function Page() {
  return (
    <Suspense fallback={<main className="carregando" aria-busy="true" />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  if (!adminConfigurado()) {
    return (
      <main className="admin admin--aviso">
        <p>Painel desligado: falta configurar ADMIN_PASSWORD (12 caracteres ou mais).</p>
      </main>
    );
  }
  if (!(await temAcessoAdmin())) return <EntradaAdmin />;

  if (!bancoConfigurado()) {
    return (
      <main className="admin admin--aviso">
        <p>Sem banco neste ambiente (preview). O painel só funciona em produção ou no desenvolvimento local.</p>
      </main>
    );
  }

  const linhas = await listarMomentos();
  const meses = MESES.map((mes) => ({
    id: mes.id,
    titulo: mes.titulo,
    itens: paraItens(linhas.filter((l) => l.mes === mes.id), mes.titulo),
  }));
  return <PainelAdmin meses={meses} senha={await obterSenha()} />;
}
