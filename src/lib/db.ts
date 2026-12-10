import "server-only";
import postgres from "postgres";

let cliente: ReturnType<typeof postgres> | undefined;

export function bancoConfigurado(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Conexão com o Postgres do Supabase.
 * DATABASE_URL deve ser a string do "Transaction pooler" (porta 6543): a conexão direta
 * (porta 5432) só tem IPv6 e não funciona nas funções da Vercel.
 */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  // prepare: false é exigido pelo pooler em modo transação.
  cliente ??= postgres(url, { prepare: false, max: 1, ssl: "require", idle_timeout: 20, connect_timeout: 10 });
  return cliente;
}
