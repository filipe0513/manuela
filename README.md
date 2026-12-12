# Manuela

Site-lembrancinha da maternidade: história mês a mês, palpites M-A-N-U-E-L-A e recados em vídeo.
Decisões e pendências do projeto em [docs/resumo.md](docs/resumo.md).

> **O repo é público.** Fotos, textos da história, senhas e chaves nunca entram no git (ver `.gitignore`).

## Rodando

```bash
npm install
cp .env.example .env.local   # preencha SITE_PASSWORD e SESSION_SECRET
npm run dev
```

Sem `content/historia.json`, o site mostra um conteúdo de exemplo genérico.

## Conteúdo local (fora do git)

```
content/
  historia.json   # { "meses": [{ "id", "titulo", "emBreve?", "blocos": [...] }] }
  fotos/          # arquivos citados nos blocos { "tipo": "foto", "arquivo": "x.jpg", "alt": "..." }
```

Os tipos estão em [src/content/tipos.ts](src/content/tipos.ts).

## Como o acesso funciona

- A senha (dia e mês, só dígitos) é conferida no servidor ([src/app/actions.ts](src/app/actions.ts)); a história nem vai no HTML antes disso.
- A senha pode ser trocada no `/admin` (tabela `config`), valendo na hora. Sem uma salva, vale `SITE_PASSWORD`.
- O cookie `httpOnly` é assinado e inclui a senha na assinatura: trocar a senha desloga todo mundo.
- Fotos só saem por `/midia/[arquivo]`, que confere o cookie.
- Indexação bloqueada em três camadas: meta `robots`, `robots.txt` e cabeçalho `X-Robots-Tag`.
- A senha é uma cortina, não um cadeado: são só 366 combinações.

## Próximos passos

Identidade visual (tokens em `src/app/globals.css`), palpites, recado em vídeo, e-mails e painel admin.
