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
  /** Preenchido só nas linhas que são grupo (sem texto nem foto). */
  titulo: string | null;
  /** Grupo ao qual o momento pertence; nulo para solto e para o próprio grupo. */
  grupo_id: string | null;
};

export type DadosMomento = { texto: string | null; arquivo: string | null; alt: string | null };

/** Todos os momentos, já na ordem de exibição dentro de cada mês. */
export async function listarMomentos(): Promise<LinhaMomento[]> {
  return db()<LinhaMomento[]>`
    select id, mes, ordem, texto, arquivo, alt, titulo, grupo_id
    from historia_momentos
    order by mes, ordem, criado_em`;
}

export async function buscarMomento(id: string): Promise<LinhaMomento | null> {
  const [linha] = await db()<LinhaMomento[]>`
    select id, mes, ordem, texto, arquivo, alt, titulo, grupo_id from historia_momentos where id = ${id}`;
  return linha ?? null;
}

/** Cria no fim do mês, ou no fim do grupo quando `grupoId` é dado (o mês é o do grupo). */
export async function criarMomento(mes: IdMes, dados: DadosMomento, grupoId?: string): Promise<void> {
  if (grupoId) {
    await db()`
      insert into historia_momentos (mes, ordem, texto, arquivo, alt, grupo_id)
      select g.mes,
        (select coalesce(max(ordem), 0) + 1 from historia_momentos where grupo_id = g.id),
        ${dados.texto}, ${dados.arquivo}, ${dados.alt}, g.id
      from historia_momentos g
      where g.id = ${grupoId} and g.titulo is not null`;
    return;
  }
  await db()`
    insert into historia_momentos (mes, ordem, texto, arquivo, alt)
    values (
      ${mes},
      (select coalesce(max(ordem), 0) + 1 from historia_momentos where mes = ${mes} and grupo_id is null),
      ${dados.texto}, ${dados.arquivo}, ${dados.alt}
    )`;
}

export async function criarGrupo(mes: IdMes, titulo: string): Promise<void> {
  await db()`
    insert into historia_momentos (mes, ordem, titulo)
    values (
      ${mes},
      (select coalesce(max(ordem), 0) + 1 from historia_momentos where mes = ${mes} and grupo_id is null),
      ${titulo}
    )`;
}

export async function renomearGrupo(id: string, titulo: string): Promise<void> {
  await db()`update historia_momentos set titulo = ${titulo} where id = ${id} and titulo is not null`;
}

export async function editarMomento(id: string, dados: DadosMomento): Promise<void> {
  await db()`
    update historia_momentos
    set texto = ${dados.texto}, arquivo = ${dados.arquivo}, alt = ${dados.alt}
    where id = ${id} and titulo is null`;
}

export async function apagarMomento(id: string): Promise<void> {
  await db()`delete from historia_momentos where id = ${id} and titulo is null`;
}

/** Troca a posição com o vizinho de cima ou de baixo (no mesmo mês e no mesmo grupo). Nas pontas, não faz nada. */
export async function moverMomento(id: string, direcao: "cima" | "baixo"): Promise<void> {
  await db().begin(async (sql) => {
    const [atual] = await sql<{ mes: string; ordem: number; grupo_id: string | null }[]>`
      select mes, ordem, grupo_id from historia_momentos where id = ${id} for update`;
    if (!atual) return;

    const [vizinho] =
      direcao === "cima"
        ? await sql<{ id: string; ordem: number }[]>`
            select id, ordem from historia_momentos
            where mes = ${atual.mes} and grupo_id is not distinct from ${atual.grupo_id} and ordem < ${atual.ordem}
            order by ordem desc limit 1 for update`
        : await sql<{ id: string; ordem: number }[]>`
            select id, ordem from historia_momentos
            where mes = ${atual.mes} and grupo_id is not distinct from ${atual.grupo_id} and ordem > ${atual.ordem}
            order by ordem asc limit 1 for update`;
    if (!vizinho) return;

    await sql`update historia_momentos set ordem = ${vizinho.ordem} where id = ${id}`;
    await sql`update historia_momentos set ordem = ${atual.ordem} where id = ${vizinho.id}`;
  });
}

/** Fotos de dentro de um grupo, na ordem. */
export async function momentosDoGrupo(grupoId: string): Promise<LinhaMomento[]> {
  return db()<LinhaMomento[]>`
    select id, mes, ordem, texto, arquivo, alt, titulo, grupo_id
    from historia_momentos where grupo_id = ${grupoId} order by ordem, criado_em`;
}

/**
 * Apaga só o grupo: os momentos dele voltam soltos para o mês, no lugar onde o grupo estava
 * e na mesma ordem que tinham dentro dele.
 */
export async function apagarGrupo(id: string): Promise<void> {
  await db().begin(async (sql) => {
    const [grupo] = await sql<{ mes: string; ordem: number }[]>`
      select mes, ordem from historia_momentos where id = ${id} and titulo is not null for update`;
    if (!grupo) return;

    const filhos = await sql<{ id: string }[]>`
      select id from historia_momentos where grupo_id = ${id} order by ordem, criado_em for update`;

    // Abre espaço depois do grupo para os momentos que estavam dentro dele.
    await sql`
      update historia_momentos set ordem = ordem + ${filhos.length}
      where mes = ${grupo.mes} and grupo_id is null and ordem > ${grupo.ordem}`;
    for (const [i, filho] of filhos.entries()) {
      await sql`update historia_momentos set grupo_id = null, ordem = ${grupo.ordem + i} where id = ${filho.id}`;
    }
    await sql`delete from historia_momentos where id = ${id}`;
  });
}

/**
 * Põe um momento dentro de um grupo (no fim dele) ou o tira dele (logo depois do grupo).
 * O grupo precisa ser do mesmo mês do momento.
 */
export async function moverParaGrupo(id: string, grupoId: string | null): Promise<boolean> {
  return db().begin(async (sql) => {
    const [momento] = await sql<{ mes: string; grupo_id: string | null }[]>`
      select mes, grupo_id from historia_momentos where id = ${id} and titulo is null for update`;
    if (!momento || momento.grupo_id === grupoId) return Boolean(momento);

    if (grupoId) {
      const [grupo] = await sql<{ id: string }[]>`
        select id from historia_momentos where id = ${grupoId} and titulo is not null and mes = ${momento.mes}`;
      if (!grupo) return false;
      await sql`
        update historia_momentos
        set grupo_id = ${grupoId},
            ordem = (select coalesce(max(ordem), 0) + 1 from historia_momentos where grupo_id = ${grupoId})
        where id = ${id}`;
      return true;
    }

    // Sai do grupo: fica logo depois dele na sequência do mês.
    const [grupo] = await sql<{ ordem: number }[]>`
      select ordem from historia_momentos where id = ${momento.grupo_id} for update`;
    let ordem: number;
    if (grupo) {
      ordem = grupo.ordem + 1;
      await sql`
        update historia_momentos set ordem = ordem + 1
        where mes = ${momento.mes} and grupo_id is null and ordem >= ${ordem}`;
    } else {
      const [fim] = await sql<{ proxima: number }[]>`
        select coalesce(max(ordem), 0) + 1 as proxima from historia_momentos
        where mes = ${momento.mes} and grupo_id is null`;
      ordem = fim.proxima;
    }
    await sql`update historia_momentos set grupo_id = null, ordem = ${ordem} where id = ${id}`;
    return true;
  });
}

/**
 * Muda um momento solto, um grupo (com tudo que tem dentro) ou um momento de dentro de grupo para outro mês.
 * Vai para o fim do mês novo; quem estava num grupo sai dele e fica solto.
 */
export async function moverParaMes(id: string, mes: IdMes): Promise<boolean> {
  return db().begin(async (sql) => {
    const [item] = await sql<{ mes: string; titulo: string | null }[]>`
      select mes, titulo from historia_momentos where id = ${id} for update`;
    if (!item) return false;
    if (item.mes === mes) return true;

    await sql`
      update historia_momentos
      set mes = ${mes}, grupo_id = null,
          ordem = (select coalesce(max(ordem), 0) + 1 from historia_momentos where mes = ${mes} and grupo_id is null)
      where id = ${id}`;
    if (item.titulo !== null) await sql`update historia_momentos set mes = ${mes} where grupo_id = ${id}`;
    return true;
  });
}
