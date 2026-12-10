/** Endereço público do site (o apex manuelanasceu.com redireciona para o www). Muda com SITE_URL. */
export const SITE_URL = (process.env.SITE_URL || "https://www.manuelanasceu.com").replace(/\/+$/, "");

export const URL_APURACAO = `${SITE_URL}/apuracao`;
