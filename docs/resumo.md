# Lembrancinha da Manuela: resumo para continuar o projeto

> Documento de passagem entre conversas. Ele separa o que já foi **DECIDIDO** pelo Filipe, o que é **PROPOSTA** do Claude ainda não confirmada e o que está **PENDENTE**.
> Data: 09/12/2026. Nascimento previsto para dezembro de 2026, com **menos de 1 semana** de prazo.

---

## 1. Contexto

- Filipe trabalha como dev frontend e lidera um time. A primeira filha é a **Lara**, e a segunda, a **Manuela**, está para nascer.
- Na gravidez da Lara, ele fez uma **cerveja caseira** de lembrancinha para as visitas da maternidade. As iniciais dos ingredientes formavam **L-A-R-A**, uma amiga criou o rótulo e ele escreveu o texto.
- Hoje o contexto dele é engenharia de software, não mais cerveja. A ideia é repetir o gesto em versão tech: um site acessado por QR code.

## 2. Conceito geral (DECIDIDO)

Uma **tag com QR code presa nos docinhos** da maternidade leva a um **site responsivo** com:

1. **A história da Manuela, mês a mês**, de abril (a descoberta) até dezembro (o nascimento), com rolagem e conteúdo que vai surgindo na tela.
2. **No fim, a seção de palpites** baseada no acróstico M-A-N-U-E-L-A.
3. **Um recado em vídeo** para a Manuela abrir no futuro. **Cada visita escolhe a idade** em que ela vai assistir.

Princípio central: a lembrancinha **inverte o sentido do presente**. Na LARA, o presente ia para as visitas. Aqui, as visitas deixam algo para a Manuela.

Visual: **moderno, bonito e suave**. A identidade visual vai ser feita antes, alinhada ao **projeto do quarto** dela.

---

## 3. História mês a mês (DECIDIDO)

- **9 seções**: abril, maio, junho, julho, agosto, setembro, outubro, novembro e dezembro.
- Cada seção aceita **várias fotos e vários textos**, em quantidade e ordem livres.
- Ficar longo **não é problema**. Na visão do Filipe, quem não ler na hora fica curioso e volta depois.
- Dezembro termina com o nascimento e emenda nos palpites.

**PROPOSTA:**
- Conteúdo separado do código e **fora do repo**, que é público (ver seção 7). Ele fica organizado em blocos do tipo `foto` e `texto` por mês:
  - o Filipe mantém uma pasta local `content/`, ignorada pelo git, com um `historia.json` e as fotos;
  - um script (`content:sync`) comprime as fotos e sobe tudo para o storage privado e o banco;
  - o painel admin permite **adicionar um bloco pelo celular**, para a foto e a frase do nascimento entrarem sem computador.
- As fotos são servidas só para quem passou pela senha (rota que confere o cookie, ou URL assinada temporária). Nunca por URL pública.
- Antes do parto, dezembro mostra algo como "estamos chegando…".
- Um botão discreto e fixo "ir para os palpites ↓" para quem estiver com pressa.
- Fotos comprimidas, para carregar bem no 4G da maternidade.
- Animações de rolagem em CSS nativo (scroll-driven animations), com alternativa via IntersectionObserver. Para quem ativou "reduzir movimento" no celular, tudo aparece sem animação.

### 3b. Momentos em polaroid + painel admin (DECIDIDO e implementado em 10/12/2026)

- Cada mês é uma sequência de **momentos**: **foto + texto**, **só foto** ou **só texto**. Isso substitui os "blocos" livres.
- Layout de **polaroid** (Instagram antigo), uma por vez, em coluna, levemente girada (alternando). Com foto, o texto vai na **faixa branca de baixo**, que cresce com o texto (até 600 caracteres). No momento só texto, o texto ocupa o quadrado da foto.
- **Painel `/admin`** pelo celular, usado **só pelo Filipe** (senha em `ADMIN_PASSWORD`, cookie próprio). Permite adicionar, editar (trocar/remover foto), apagar e reordenar (↑↓). Não tem rascunho: o que é salvo aparece no site na hora, sem deploy.
- A foto é comprimida **no próprio celular** antes do envio (1600 px, WebP) e guardada no **Supabase Storage, bucket privado `historia`**. O site mostra a foto só para quem passou pela senha (`/midia/...` redireciona para uma URL assinada de 7 dias, que o navegador guarda por 6). Cada foto tem também uma miniatura de 800 px (pasta `mini/`), que é o que a história mostra; tocar na foto abre a inteira em tela cheia. Em desenvolvimento, as fotos ficam em `content/fotos/`.
- Tabela `historia_momentos` em `db/schema.sql`. Os 9 meses são fixos em `src/content/meses.ts`. Os previews (sem banco) mostram o exemplo genérico.
- **Para ligar em produção (Filipe):**
  1. rodar o `db/schema.sql` no SQL Editor do Supabase;
  2. criar o bucket **privado** `historia` em Storage;
  3. cadastrar `ADMIN_PASSWORD`, `SUPABASE_URL` e `SUPABASE_SECRET_KEY` na Vercel, só em Production.
- Ainda fora do painel: marcar o gabarito e o e-mail de ranking.

---

## 4. Palpites: acróstico MANUELA

- **Versão atual das perguntas e alternativas: [palpites.md](palpites.md)** (revisada pelo Filipe em 10/12/2026).
- Temas: **M**úsica para dormir, **A**pelido, **N**hac (primeira comida), **U**ma palavrinha (primeira palavra), **E**ngatinhar (meses), **L**ara, **A**ndar (meses). Perguntas na 1ª pessoa.
- Critério do Filipe: perguntas leves, sem constrangimento nem pressão. Nada de profissão, aparência ou desempenho. "Com quem vai parecer" ficou de fora.
- Todos os palpites se resolvem até o 1º aniversário, o que dá um motivo natural para mandar o "resultado do bolão".
- **PROPOSTA:** múltipla escolha com "outro" opcional nas perguntas de texto, para a apuração automática funcionar.

## 5. Recado em vídeo (DECIDIDO + PROPOSTA)

- DECIDIDO: cada visita escolhe a idade da Manuela para a entrega.
- PROPOSTA:
  - limite de **60 segundos**;
  - passo **opcional** depois dos palpites, para não competir com eles;
  - upload direto do celular para o storage, porque as funções da Vercel não aceitam vídeos grandes passando por elas;
  - botão **"exportar tudo"** no painel admin, para o Filipe guardar os vídeos no próprio drive. Nenhum host garante 15 anos ou mais.
- A entrega futura é feita pelos pais. E-mail agendado não funciona para prazos de anos.

---

## 6. Senha de acesso (DECIDIDO + PROPOSTA)

- DECIDIDO:
  - senha **curta, de 4 dígitos**, com a **data de nascimento (dia e mês)**;
  - indexação no Google bloqueada (noindex);
  - a senha precisa ser **parametrizável sem depender do Filipe**.
- Conflito resolvido: as tags são impressas **antes** do parto, então a data não pode ir impressa. A solução é uma **charada na tag**: *"Conheça minha história. A senha é o dia e o mês em que eu nasci."* Quem está na maternidade sabe a resposta.
- PROPOSTA:
  - a senha fica **no banco** e é editável no **painel admin pelo celular**, sem redeploy. Assim o Filipe ou a esposa trocam no dia do parto. O Claude não tem acesso à Vercel do Filipe e não consegue trocar variáveis de ambiente;
  - a senha é conferida **no servidor**, sem aparecer no código da página, e um cookie evita que a pessoa tenha que digitar de novo;
  - até o parto, fica uma senha provisória escolhida pelo Filipe;
  - limite assumido: são só 366 combinações possíveis. É uma **cortina, não um cadeado**, e isso é aceitável para o caso.

---

## 7. Arquitetura técnica

- **DECIDIDO:**
  - hospedagem na **Vercel**;
  - e-mails pelo **Resend**;
  - código no **GitHub do Filipe**, repo [`filipe0513/manuela`](https://github.com/filipe0513/manuela), **público** (decidido em 10/12/2026);
  - como o repo é público, **nada de conteúdo pessoal vai para o git**: fotos, textos da história, senhas e chaves ficam no banco, no storage e nas variáveis de ambiente;
  - **o Claude desenvolve**, com ajuda do Filipe.
- **PROPOSTA:**
  - **Next.js** na Vercel;
  - **Postgres (Neon)** para participantes, palpites, recados e configuração, incluindo a senha;
  - storage de vídeo no **Cloudflare R2 ou no Vercel Blob**, com upload direto do cliente;
  - **e-mails:** confirmação dos palpites logo depois do envio, e um e-mail para todos quando o Filipe marcar no painel a resposta real de uma letra, com o mini ranking de quem acertou e quem errou;
  - **painel admin** com senha, onde o Filipe marca as respostas reais, troca a senha do site e vê e exporta os recados;
  - **LGPD:** checkbox de consentimento, porque o site coleta e-mail e vídeo de terceiros.
- [Hipótese ainda não verificada] O plano gratuito do Resend deve atender de 50 a 100 visitas. Confirmar antes do deploy.
- O Filipe cria as contas (Vercel, Neon, Resend e R2) e faz o deploy. O Claude não tem acesso a elas.

## 8. Tag física (DECIDIDO + PROPOSTA)

- DECIDIDO: tag presa nos **docinhos**, com o QR code.
- PROPOSTA:
  - tag com cerca de **5×5 cm**;
  - QR com **no mínimo 2×2 cm**;
  - **URL curta escrita por extenso** embaixo do QR, porque o docinho é comido e a tag pode ir para o lixo;
  - a charada da senha impressa na tag;
  - texto de gancho sugerido: *"A Lara tinha receita de cerveja. A Manuela tem receita de palpites."*

---

## 7b. E-mail e banco (decisões de 10/12/2026)

- DECIDIDO: banco de dados no **Supabase** (plano gratuito; atenção à pausa por inatividade) e e-mail pelo **Resend**.
- DECIDIDO: comprar um **domínio barato só para o remetente de e-mail** (verificado no Resend). O site e o QR continuam em `manuela-zeta.vercel.app`. Sem domínio verificado, o Resend só envia para o e-mail da própria conta.
- DECIDIDO: no quiz, **e-mail opcional** (só para receber o ranking a cada conquista) e nome livre, ex.: "tio Fulano". Quem não deixa e-mail vê o ranking no site.
- DECIDIDO: **banco de produção só no Supabase; em desenvolvimento, Postgres local** (`postgresql://localhost:5432/manuela`). O mesmo `db/schema.sql` roda nos dois. Na Vercel, `DATABASE_URL` vai **só em Production**: previews da `dev` não tocam o banco de produção (e recusam o envio).
- DECIDIDO: domínio **`manuelanasceu.com`** comprado e ligado à Vercel (hoje redireciona para `www.manuelanasceu.com`). Será também o remetente de e-mail no Resend.
- Segredos (`DATABASE_URL`, `RESEND_API_KEY`) só em variáveis de ambiente (Vercel e `.env.local`), nunca no git.

## 7c. E-mails (estado em 10/12/2026)

- **Pronto:** e-mail de confirmação dos palpites, enviado logo após o envio, só para quem deixou e-mail. Código em `src/lib/email.ts` (Resend) e `src/lib/emails/confirmacao.ts`. Textos do usuário são escapados no HTML. Falha de e-mail nunca perde o palpite.
- Sem `RESEND_API_KEY` (desenvolvimento) o e-mail não é enviado: aparece no log do servidor.
- Remetente padrão: `Manuela <manuela@manuelanasceu.com>` (muda com `EMAIL_REMETENTE`). Respostas dos convidados só chegam a alguém se `EMAIL_RESPONDER_PARA` apontar para uma caixa real; sem ela, o rodapé não promete resposta.
- **Pendente:** e-mail de ranking a cada conquista (depende do painel admin e do gabarito).

## 8b. Arte da tag (10/12/2026)

- DECIDIDO: tag **amarrada** (com furo) e texto final: *"Painho resolveu colocar meus melhores momentos aqui e a senha é meu aniversário. Obrigada pela visita! Manuela"*. O gancho da Lara e a charada anterior saíram.
- Formato **5×7 cm na vertical** (não 5×5): com o QR em ~2,6 cm e o texto legível, 5×5 não cabia. PDF com sangria de 3 mm (56×76 mm), fontes embutidas, mais uma página de guia de corte e furo (3,5 mm a 5 mm do topo) que **não deve ser impressa**. Arquivos em `docs/identidade/tag/` (`tag-5x7.pdf`, fonte `tag.html`).
- Cores em RGB; se a gráfica pedir CMYK, converter lá.
- A URL da tag e o QR são `manuelanasceu.com` (atualizado em 10/12/2026; antes eram o endereço da Vercel).

## 9. Identidade visual: **direção A "Bosque" escolhida** (10/12/2026)

- DECIDIDO: direção A, extraída do quarto (papel de parede de bosque, teto rosa, poltrona terracota). Fontes **Fraunces** (nome e meses, itálico) + **Nunito** (textos). Cogumelo, ramo e bolota como elementos gráficos. Paleta em `src/app/globals.css`. Comparativo das 3 direções em `docs/identidade/direcoes.html`.
- Já aplicada no site. Falta aplicar na arte da tag.

### Histórico do processo (antes da escolha)

O Filipe quer fechar a identidade visual **antes** do código, alinhada ao **projeto do quarto da Manuela**.

Processo proposto, **com prazo de 1 dia** para não atrasar a gráfica:

1. O Filipe manda **fotos do quarto**, mesmo inacabado, o projeto ou moodboard (se existir), tecidos, papel de parede e objetos marcantes.
2. O Claude extrai:
   - a **paleta** com cores exatas;
   - **2 fontes**, uma expressiva para o nome e os meses e uma limpa para os textos;
   - um **elemento gráfico recorrente** vindo do quarto;
   - o **tom de voz** das frases.
3. O Claude apresenta **2 ou 3 direções** lado a lado, aplicadas nas peças reais:
   - tag de 5×5 cm;
   - abertura do site;
   - bloco de mês;
   - tela de palpite.
4. O Filipe escolhe ou mistura, e tudo vira **design tokens** usados direto no código. Tag e site ficam idênticos.

**Perguntas em aberto para esta etapa:**
- A **amiga que fez o rótulo da LARA** entra de novo, por exemplo fazendo o lettering do nome "Manuela"? Isso daria continuidade com a primeira filha, mas depende da agenda dela. Sem ela, a solução é tipográfica.
- Algo **precisa** aparecer, como um desenho da Lara ou um objeto do quarto?

---

## 10. Pendências gerais

- [ ] Fotos e projeto do quarto, para a identidade visual.
- [ ] Decidir se a amiga participa.
- [x] **Domínio:** `manuelanasceu.com` (comprado e ligado à Vercel em 10/12/2026). O QR e a URL por extenso na tag usam esse endereço. `manuela-zeta.vercel.app` continua funcionando, mas não é mais o oficial. **Não deixar o domínio vencer** (renovar todo ano): as tags impressas dependem dele. QR em `docs/identidade/qr/`.
- [ ] ~~**Domínio:** o Filipe ainda vai comprar. Não é bloqueio agora, mas **precisa estar definido no dia de mandar a tag para a gráfica**.~~
- [ ] Fotos e frases da história separadas por mês, de abril a dezembro (pode vir bagunçado, o Claude organiza).
- [ ] Senha provisória para testes.
- [ ] Revisar as alternativas dos palpites, depois que o Claude escrever.
- [x] Repositório no GitHub: `filipe0513/manuela` (público).
- [ ] Contas na Vercel, no Neon, no Resend e no storage de vídeo.

## 11. Cronograma (PROPOSTA)

1. **Dia 1:** identidade visual fechada, arte da tag e domínio comprado.
2. **Dia 2:** tags na gráfica e página provisória ("em breve") no domínio, para o QR já funcionar.
3. **Dias 2 a 4:** desenvolvimento do site, palpites, vídeo, e-mails e painel admin. O Filipe testa no celular.
4. **Dia 5:** folga para imprevistos, como o parto chegar antes.

**Caminho crítico:** domínio + identidade visual → tag → gráfica. O app pode ser desenvolvido em paralelo.

## 12. Estimativas de consumo informadas ao Filipe (ainda não confirmadas por ele)

- Direções de identidade visual: entre 30 e 50 mil tokens.
- App completo (história, palpites, vídeo, e-mails e painel admin): entre 130 e 200 mil tokens.
