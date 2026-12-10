import "server-only";
import type { IdMes } from "@/content/meses";
import { db } from "./db";

export type LinhaMomento = {
  id: string;
  mes: IdMes;
  ordem: number;
  texto: string | null;
  arquivo: string | null;
  alt: string | null;
};

export type DadosMomento = { texto: string | null; arquivo: string | null; alt: string | null };

/** Todos os momentos, já na ordem de exibição dentro de cada mês. */
export async function listarMomentos(): Promise<LinhaMomento[]> {
  return db()<LinhaMomento[]>`
    select id, mes, ordem, texto, arquivo, alt
    from historia_momentos
    order by mes, ordem, criado_em`;
}

export async function buscarMomento(id: string): Promise<LinhaMomento | null> {
  const [linha] = await db()<LinhaMomento[]>`
    select id, mes, ordem, texto, arquivo, alt from historia_momentos where id = ${id}`;
  return linha ?? null;
}

/** Cria no fim do mês. */
export async function criarMomento(mes: IdMes, dados: DadosMomento): Promise<void> {
  await db()`
    insert into historia_momentos (mes, ordem, texto, arquivo, alt)
    values (
      ${mes},
      (select coalesce(max(ordem), 0) + 1 from historia_momentos where mes = ${mes}),
      ${dados.texto}, ${dados.arquivo}, ${dados.alt}
    )`;
}

export async function editarMomento(id: string, dados: DadosMomento): Promise<void> {
  await db()`
    update historia_momentos
    set texto = ${dados.texto}, arquivo = ${dados.arquivo}, alt = ${dados.alt}
    where id = ${id}`;
}

export async function apagarMomento(id: string): Promise<void> {
  await db()`delete from historia_momentos where id = ${id}`;
}

/** Troca a posição com o vizinho de cima ou de baixo no mesmo mês. Nas pontas, não faz nada. */
export async function moverMomento(id: string, direcao: "cima" | "baixo"): Promise<void> {
  await db().begin(async (sql) => {
    const [atual] = await sql<{ mes: string; ordem: number }[]>`
      select mes, ordem from historia_momentos where id = ${id} for update`;
    if (!atual) return;

    const [vizinho] =
      direcao === "cima"
        ? await sql<{ id: string; ordem: number }[]>`
            select id, ordem from historia_momentos
            where mes = ${atual.mes} and ordem < ${atual.ordem}
            order by ordem desc limit 1 for update`
        : await sql<{ id: string; ordem: number }[]>`
            select id, ordem from historia_momentos
            where mes = ${atual.mes} and ordem > ${atual.ordem}
            order by ordem asc limit 1 for update`;
    if (!vizinho) return;

    await sql`update historia_momentos set ordem = ${vizinho.ordem} where id = ${id}`;
    await sql`update historia_momentos set ordem = ${atual.ordem} where id = ${vizinho.id}`;
  });
}
