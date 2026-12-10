import "server-only";
import postgres from "postgres";

let cliente: ReturnType<typeof postgres> | undefined;

export function bancoConfigurado(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Conexão com o Postgres.
 * - Produção: DATABASE_URL = string do "Transaction pooler" do Supabase (porta 6543). A conexão
 *   direta (porta 5432) só tem IPv6 e não funciona nas funções da Vercel.
 * - Desenvolvimento: DATABASE_URL = Postgres local, ex.: postgresql://localhost:5432/manuela.
 */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  // SSL é obrigatório no Supabase; no Postgres local (desenvolvimento) não há SSL.
  const local = ["localhost", "127.0.0.1", "::1"].includes(new URL(url).hostname);
  // prepare: false é exigido pelo pooler em modo transação.
  cliente ??= postgres(url, {
    prepare: false,
    max: 1,
    ssl: local ? false : "require",
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return cliente;
}
