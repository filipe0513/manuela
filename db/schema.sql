-- Schema do projeto Manuela (Supabase / Postgres).
-- Rode no SQL Editor do Supabase (produção) e no Postgres local (desenvolvimento).
-- É seguro rodar de novo (usa "if not exists").
-- Local: psql -d manuela -f db/schema.sql
--
-- SEGURANÇA: o site acessa o banco SÓ pelo servidor, com a connection string.
-- A API pública do Supabase (chave "publishable"/anon) não pode ler nem gravar nada aqui:
-- RLS ligado, sem nenhuma policy, e permissões revogadas para anon/authenticated.

-- Palpites enviados pelas visitas.
create table if not exists public.palpites_envios (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null check (char_length(nome) between 2 and 80),
  email         text check (email is null or char_length(email) <= 120),
  consentimento boolean not null check (consentimento),
  respostas     jsonb not null,
  criado_em     timestamptz not null default now()
);

-- Uma resposta por e-mail (sem e-mail, não há como barrar repetição).
create unique index if not exists palpites_envios_email_unico
  on public.palpites_envios (lower(email)) where email is not null;

-- Respostas reais, marcadas no painel admin quando cada coisa acontecer.
create table if not exists public.gabarito (
  pergunta_id text primary key,
  resposta    text not null,
  marcado_em  timestamptz not null default now()
);

-- Configurações editáveis sem redeploy (ex.: senha do site).
create table if not exists public.config (
  chave          text primary key,
  valor          text not null,
  atualizado_em  timestamptz not null default now()
);

-- Momentos da história, mês a mês (editados em /admin). Foto + texto, só foto ou só texto.
-- "arquivo" é o nome da foto no storage privado (bucket "historia" no Supabase).
create table if not exists public.historia_momentos (
  id        uuid primary key default gen_random_uuid(),
  mes       text not null check (mes in ('abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro')),
  ordem     integer not null,
  texto     text check (texto is null or char_length(texto) between 1 and 600),
  arquivo   text,
  alt       text check (alt is null or char_length(alt) <= 200),
  criado_em timestamptz not null default now(),
  check (texto is not null or arquivo is not null)
);

create index if not exists historia_momentos_mes_ordem on public.historia_momentos (mes, ordem);

-- Fecha a API pública.
alter table public.palpites_envios   enable row level security;
alter table public.gabarito          enable row level security;
alter table public.config            enable row level security;
alter table public.historia_momentos enable row level security;

-- Os papéis anon/authenticated só existem no Supabase; num Postgres local este bloco não faz nada.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on public.palpites_envios, public.gabarito, public.config, public.historia_momentos from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on public.palpites_envios, public.gabarito, public.config, public.historia_momentos from authenticated';
  end if;
end $$;
