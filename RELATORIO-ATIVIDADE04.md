# Relatório — Atividade 04 (Agentes · UFPB)

**Uso de um agente de codificação para implementar uma melhoria em um projeto open source**

- **Aluno:** Hugo Ryan Santos de França Silva — matrícula 20230103070
- **Data da sessão:** 27/11/2026, das 08:14 às ~08:55 (horário local, -03:00)
- **Fork:** https://github.com/hugo-ryanf/BrasilAPI, branch `feat/placa`
- **Fontes deste relatório:** `NOTAS-AGENTE.md` (diário escrito pelo agente ao fim de cada
  etapa), `git log main..feat/placa` e o histórico da sessão do agente.

---

## 1. Projeto e melhoria

**Projeto:** [BrasilAPI](https://github.com/BrasilAPI/BrasilAPI), uma API pública e gratuita de
dados brasileiros (CEP, CNPJ, bancos, feriados etc.). Usa Next.js 12 com API routes em
`pages/api/`, testes E2E com Vitest 3 e ESLint (Airbnb) com Prettier. O repositório tem um
`CLAUDE.md` com regras para agentes de IA e um `docs/ENDPOINT_GUIDE.md` com os templates de endpoint.

**Melhoria:** novo endpoint `GET /api/placa/v1/{placa}`. Ele valida a placa de um veículo
brasileiro, identifica o padrão (antigo `ABC1234` ou Mercosul `ABC1C34`) e devolve a placa
equivalente no outro padrão. A conversão troca o 5º caractere entre `0–9` e `A–J`; placas
Mercosul com `K–Z` não têm equivalente. A entrada aceita minúsculas, hífen e espaço, e um formato
inválido devolve 400 com o `BadRequestError` do projeto.

**Resultado:** 7 commits na branch `feat/placa` até a entrega (`069bba7`…`df010c8`), que somam
23 arquivos e +1854/−590 linhas em relação ao `main`; depois deles vêm apenas commits de
correção deste relatório (`git log --oneline main..feat/placa` mostra a lista atual). Desse total, 4 arquivos são a feature, 1 é ajuste de documentação (`basic_info.json`), 14 são
correções de lint pré-existentes e 4 são os registros do processo e da entrega
(`NOTAS-AGENTE.md`, `PLANO-AGENTE.md`, `ALTERACOES.md` e este relatório).
A suíte do endpoint tem 28 testes E2E, todos passando, e o `npm run fix` termina com 0 erros.
Detalhes em `ALTERACOES.md`.

## 2. Ferramenta, modelo e estrutura de agentes

| Item | Valor |
|---|---|
| Ferramenta | **Claude Code** (CLI da Anthropic), em terminal no Windows 11 |
| Modelo | **Claude Opus 5.5** (`claude-opus-5-5`), no agente principal e nos subagentes |
| Ferramentas usadas pelo agente | shell (Git Bash e PowerShell), leitura e edição de arquivos, `gh` (GitHub CLI), lançamento de subagentes |
| Ambiente do projeto | Node 20.20.2 portátil (o Node do sistema é 24), npm 10.8.2 |

### Estrutura

```
Agente principal (Claude Code, conversa com o aluno)
 ├─ Etapas 0–2 sozinho: ambiente, plano, lint, serviço
 ├─ Etapa 3: rota (sozinho) + 2 subagentes EM PARALELO
 │    ├─ Subagente "testes": escreve tests/placa-v1.test.js
 │    └─ Subagente "docs":   escreve pages/docs/doc/placa.json
 ├─ Etapa 4: 1 subagente NOVO, sem contexto da implementação
 │    └─ Subagente "revisor": revisão somente leitura contra o CLAUDE.md
 └─ Etapa 5: entrega (documentos, build, push)
```

| Subagente | Tipo | Execução | Tool calls | Duração | Tokens |
|---|---|---|---|---|---|
| Testes | `general-purpose` | segundo plano, em paralelo com o de docs | 11 | ~119 s | 67.907 |
| Docs | `general-purpose` | segundo plano, em paralelo com o de testes | 13 | ~98 s | 69.356 |
| Revisor | `general-purpose` | segundo plano, depois do commit da Etapa 3 | 28 | ~346 s | 127.186 |

Os números vêm das notificações de término dos subagentes.

- **Os subagentes começam sem a conversa.** O agente principal escreveu para cada um um prompt
  autocontido com o contrato do endpoint, os arquivos a ler, o único arquivo que podiam criar, o
  que era proibido (git, `npm test`, dependências novas, outros arquivos) e um comando de
  verificação obrigatório antes de terminar.
- **O revisor recebeu de propósito só a descrição da feature,** sem as conclusões nem as
  divergências que o agente principal tinha anotado, e com regras de somente leitura.
- **O agente principal conferiu o trabalho dos subagentes** em vez de confiar nos relatórios:
  leu os arquivos inteiros, rodou os testes e fez testes de mutação.
- **Os commits** foram feitos pelo agente, a pedido do aluno, com a identidade git do próprio
  aluno (`hug0ry`) e sem trailer de coautoria.

## 3. Processo por etapa

### Prompt inicial (resumo)
O aluno passou um único prompt com o contexto da atividade, o projeto, a especificação da
melhoria com exemplos, regras de trabalho e 6 etapas (0 a 5). As regras eram: manter um
`NOTAS-AGENTE.md` atualizado, um commit por etapa em Conventional Commits, seguir CLAUDE.md,
CONTRIBUTING e o guia, seguir o CLAUDE.md quando o código existente o contradissesse, não
adicionar dependências e só parar no checkpoint ou num bloqueio real. O prompt já apontava duas
divergências conhecidas no endpoint de CPF e pedia para não copiá-las.

### Etapa 0 — Ambiente (08:14–08:20) · commit `069bba7`
- **O que deu certo:** `gh repo fork` criou o fork em `hugo-ryanf`. O clone veio completo
  (1035 commits), `upstream` foi configurado e a branch `feat/placa` foi criada.
- **Node 24 instalado; o CLAUDE.md pede `>=20 <22`.** Não havia nvm, fnm nem volta. O agente
  baixou o zip oficial do Node 20.20.2, conferiu o SHA-256 contra o `SHASUMS256.txt` e o ativou
  com um script que só altera o `PATH` do shell atual. Ficou "só neste projeto", sem trocar o
  Node do sistema (o nvm-windows trocaria globalmente).
- **Install e servidor:** `npm install` saiu com exit 0 (799 pacotes, ~3 min) e o `npm run dev`
  subiu na porta 3000.
- **Testes do CPF:** 4/4 passaram, mas com `curl` o agente provou que **2 desses 4 testes não
  verificam nada** (ver seção 7).

### Etapa 1 — Plano e checkpoint (08:20–08:28) · commit `22a0255`
- **Leitura e convenções:** o agente leu os documentos e o endpoint de CPF e, por conta própria,
  também o `app.js`, o `errorHandler`, as classes de erro, o agregador de docs e o
  `basic_info.json`. Com um script, contou os nomes de campo dos schemas OpenAPI: 157 em
  snake_case e 15 em camelCase. A partir disso propôs `placa`, `padrao` e `placa_equivalente`.
- **Erro de ambiente encontrado e corrigido:** o ESLint acusou **19.638 problemas** no repo
  limpo, quase todos `Delete ␍`. A causa era o `core.autocrlf=true` do gitconfig de sistema do Git
  para Windows: o checkout vinha com CRLF e o Prettier do projeto exige LF. O agente ajustou só o
  clone (`core.autocrlf=false` e novo checkout) e os problemas caíram para 604.
- **Bloqueio identificado:** mesmo com LF, o `main` do upstream tinha **589 erros de lint**, 6
  deles sem autofix. Por isso o hook de pre-commit (`lint-staged` → `eslint . --fix` no repo
  inteiro) barraria qualquer commit com `.js`.
- **Checkpoint:** o agente parou, mostrou um resumo de 10 linhas e fez 3 perguntas. Uma delas
  oferecia as opções A (commit separado de lint) e B (`--no-verify`).
- **Resposta do aluno:** escolheu a opção A (commit separado de lint) e aprovou o formato do
  JSON, a tag `PLACA` no grupo "Geral" e a normalização permissiva.

### Etapa 1.5 — Lint pré-existente (08:28–08:31) · commit `1431485`
- **Correção:** `npm run fix` mais 4 correções manuais que não mudam o que os testes verificam:
  um import sem uso, um teste comentado que virou `test.skip`, um `for...of` que virou `forEach`
  e 3 testes duplicados idênticos removidos.
- **Achado:** as suítes do CPTEC são **sempre puladas**. O `describeIf` é avaliado antes do
  `beforeAll` que deveria liberá-las.

### Etapa 2 — Serviço (08:33–08:35) · commit `c9da84e`
- **Serviço:** `services/placa.js` com funções puras, testado no terminal com `vite-node`
  (20 entradas mais a ida e volta de 0 a 9).
- **Decisão do agente:** pôr em maiúsculas só as letras ASCII. Com `toUpperCase()` direto,
  `abı1234` (com `ı`, o i sem ponto do turco) seria aceita como `ABI1234`.

### Etapa 3 — Rota, testes e documentação (08:36–08:38) · commit `5b8f777`
- **Rota:** `[placa].js` sem try/catch, conferida com `curl` (status, CORS e cache).
- **Subagentes em paralelo.** Trechos principais dos prompts:
  - *Testes:* "Somente `tests/placa-v1.test.js`. NÃO altere nenhum outro arquivo, NÃO rode
    `git`, NÃO rode `npm test` (ele executa `kill-port 3000`) […] PROIBIDO colocar `expect`
    dentro de `catch` sem `expect.assertions` — o teste 'CPF válido com formatação' […] nunca
    verifica nada no caminho de sucesso. […] import: `'./helpers/cors'` — o CLAUDE.md mostra
    `'../helpers'` e o guia `'../helpers/cors'`, mas os dois caminhos estão errados."
  - *Docs:* "Somente `pages/docs/doc/placa.json` […] NÃO declare `ErrorMessage` no seu arquivo
    — ele é global […] Não use nomes de schema que colidam com schemas já existentes (o merge do
    lodash sobrescreveria)."
- **Resultado dos subagentes:** 22 testes, e um OpenAPI com 3 exemplos, `enum` e `nullable`.
  Os dois rodaram as próprias verificações. O subagente de testes corrigiu 6 erros de Prettier
  antes de entregar.
- **Conferência pelo agente principal:** leu os dois arquivos, rodou a suíte (22/22) e verificou
  a spec servida em `/docs`. Também fez **testes de mutação**: quebrou o serviço de propósito e
  confirmou que os testes certos falhavam (5 falhas com a conversão errada, 8 com a validação
  desligada).

### Etapa 4 — Revisão independente (08:39–08:47) · commit `3e74585`
- **Veredito:** o revisor respondeu "aprovaria com ressalvas", com os 7 itens de "Bloqueiam o
  merge" passando, e listou 7 achados.
- **5 achados aplicados:**
  - testes que sobreviviam a regex sem `^`/`$` e à troca por `toUpperCase()`;
  - `\s` aceitando tab, NBSP e BOM;
  - mensagem de erro repetindo a entrada sem limite de tamanho;
  - nome `consultarPlaca`, que sugeria consulta a registro;
  - `converterPlaca` confiando num parâmetro externo.
- **2 achados não aplicados, com justificativa:** os diários na raiz e o commit de lint fora de
  escopo. Os dois foram pedidos ou escolhidos pelo aluno e não haverá PR.
- **Resultado:** 22 → 28 testes. Os 4 mutantes do revisor passaram a ser detectados, cada um
  pelos casos esperados.

### Etapa 5 — Entrega (08:47–~08:55)
`ALTERACOES.md`, este relatório, verificação do `npm run build` e push da branch para o fork.

## 4. O que funcionou

- **Checkpoint antes de codar.** Parar com um plano escrito antes do código permitiu levar ao
  aluno uma decisão que era dele (como tratar o lint do upstream), em vez de o agente escolher
  sozinho entre um bypass do hook e mexer em arquivos alheios.
- **Medir em vez de supor.** O estilo dos campos veio de uma contagem e não de um palpite (157 ×
  15). A causa do CRLF foi confirmada com `git config --show-origin` e `git ls-files --eol`. Os
  testes vazios do CPF foram provados com `curl`.
- **Subagentes paralelos com escopo fechado.** Cada um podia criar um único arquivo e tinha um
  comando de verificação. Os dois terminaram em cerca de 2 minutos sem conflito de arquivos.
- **Revisor sem contexto.** Sem o viés de quem implementou, ele achou um buraco real nos testes
  (as âncoras das regex) que a mutação feita pelo agente principal não pegou.
- **Testes de mutação** como verificação de que os testes "mordem". Depois do caso do CPF, um
  "passed" sozinho não bastava.
- **Diário por etapa.** O `NOTAS-AGENTE.md` permitiu escrever este relatório sem depender da
  memória.

## 5. O que não funcionou ou precisou de retrabalho

- **Ambiente Windows:** a primeira rodada de lint deu 19.638 falsos problemas por causa do CRLF,
  o que exigiu um diagnóstico e um novo checkout dos arquivos.
- **Script de apoio:** o resumo do relatório JSON do ESLint falhou 2 vezes, porque as barras
  invertidas se perdiam entre o Git Bash e o Node. O agente contornou com
  `String.fromCharCode(92)`.
- **Previsão errada no plano:** o plano dizia que `/api/placa/v1/` vazio daria 404. Na prática o
  Next responde 308. O agente corrigiu isso nas notas.
- **Retrabalho pós-revisão:** a mensagem de erro, a normalização e a assinatura de
  `converterPlaca` foram refeitas, e entraram 6 casos de teste novos. A primeira versão da suíte
  tinha 22 testes passando e ainda assim deixava passar regex sem âncora.
- **Primeira versão do subagente de testes:** tinha 6 erros de Prettier, que ele mesmo corrigiu.
- **Servidor de dev:** ao parar o servidor na Etapa 5, o `TaskStop` encerrou o shell, mas o
  processo `node` filho continuou escutando na porta 3000. O agente confirmou o PID pela linha de
  comando antes de encerrá-lo.

## 6. O que foi inesperado

- **O `main` do upstream não passa no próprio `npm run fix`** (589 erros), apesar de o CLAUDE.md
  dizer que isso bloqueia o merge. O revisor achou a provável explicação: o CI só passa o lint em
  `pages/ services/ lib/ util/ middlewares/ errors/` (`.github/workflows/e2e-tests.yml:33`), e
  os erros estão em `tests/`.
- **Dois arquivos de teste estão commitados com CRLF** no upstream.
- **O `.claude/settings.json` do repo** registra um hook com o caminho absoluto da máquina de um
  mantenedor (`/Users/cora/...`).
- **As suítes do CPTEC nunca rodam** (`describeIf` avaliado na coleta).
- **Um terceiro teste vazio no CPF** (`00000000000`), além do que o aluno já tinha apontado.
- **O Redoc esconde tags fora de `x-tagGroups`.** O CPF não está em nenhum grupo; o endpoint novo
  foi incluído em "Geral".

## 7. Divergências entre o código e o CLAUDE.md

| Onde | Divergência | O que foi feito |
|---|---|---|
| `package.json` | `engines.node: "24.x"`, enquanto o CLAUDE.md pede `>=20 <22` e o `.nvmrc` diz `20` | Node 20 (CLAUDE.md) |
| `pages/api/cpf/v1/[cpf].js` | try/catch genérico que converte tudo em `InternalError` (apontado pelo aluno) | handler sem try/catch |
| `pages/api/cpf/v1/[cpf].js` | o 1º `BadRequestError` tem `type` e `name` trocados | defaults da classe |
| `tests/cpf-v1.test.js` | "CPF válido com formatação": os `expect` só rodam no `catch` (apontado pelo aluno; o `curl` confirma 200) | sucesso com `expect` direto |
| `tests/cpf-v1.test.js` | "CPF inválido (valor) 00000000000": a API devolve 200 `{isValid:false}` e o `catch` nunca roda | erros testados com `rejects` |
| CLAUDE.md × guia × código | import do helper de CORS: CLAUDE.md usa `'../helpers'` e o guia `'../helpers/cors'`; nenhum resolve a partir de `tests/`. O código real usa `'./helpers/cors'` | `'./helpers/cors'` (o caminho do CLAUDE.md quebraria) |
| CLAUDE.md × guia | CLAUDE.md mostra `services/{domínio}/`; o guia pede `services/{dominio}.js`, com pasta só para múltiplos sub-serviços | arquivo único, conforme o guia (pedido do aluno) |
| CLAUDE.md × upstream | "`npm run fix` sem erros restantes" é bloqueador, mas o `main` não passa | commit separado de lint (opção A) |
| CLAUDE.md (template de handler) | importa `BadRequestError` no handler | não importado; ficaria sem uso (`no-unused-vars`), já que o serviço é quem lança |

## 8. Avaliação pessoal

### Familiaridade prévia com as tecnologias
Já tinha familiaridade com todas as tecnologias envolvidas:

- **JavaScript/TypeScript, Next.js e React:** a stack do projeto, incluindo API routes em
  `pages/api/` e middlewares.
- **APIs REST:** rotas, validação de entrada e códigos de erro HTTP. Já tinha construído APIs
  também em Python, com FastAPI.
- **Vitest, ESLint e Prettier:** testes, lint e formatação, incluindo hooks de pre-commit
  (`husky` + `lint-staged`).
- **OpenAPI:** documentação de endpoints em OpenAPI 3.0.
- **Git e GitHub CLI:** uso no dia a dia, com branches de feature, commits atômicos, fork e
  `upstream`.
- **Agentes de codificação:** já usava o Claude Code em outros projetos.

Como a stack não era novidade, consegui avaliar com segurança o que o agente produziu e me
concentrar no processo: como estruturar as etapas, onde pôr o checkpoint e como conferir o
trabalho dos subagentes.

### O que aprendi

1. **"Teste passando" não prova que o código foi verificado.** Dos 4 testes do CPF, 2 passam sem
   checar nada, porque os `expect` estão num `catch` que nunca roda. O que resolveu foi o teste
   de mutação: quebrar o código de propósito e ver os testes certos falharem. Mesmo assim, a
   primeira suíte da placa tinha 22 testes verdes e deixava passar regex sem âncora.
2. **Uma revisão sem contexto acha o que quem implementou não vê.** O revisor recebeu só a
   descrição da feature e encontrou 5 problemas reais que o agente principal tinha deixado
   passar, incluindo o buraco nas regex.
3. **Delegar a um subagente exige um prompt completo.** O subagente começa sem a conversa. Os que
   deram certo receberam o contrato exato, um único arquivo para criar, uma lista do que não
   fazer e um comando de verificação obrigatório.
4. **A documentação do projeto também erra.** O CLAUDE.md traz um caminho de import que não
   existe, uma versão de Node diferente da do `package.json` e uma regra de lint que o próprio
   `main` não cumpre. Seguir o documento sem conferir o código teria quebrado o teste.
5. **O ambiente pesa tanto quanto o código.** O CRLF do Git para Windows gerou 19.638 erros
   falsos de lint, e a versão do Node teve que ser isolada só para este projeto.
6. **O checkpoint é onde ficam as decisões que são minhas.** O agente parou para eu escolher
   entre mexer em arquivos do upstream e burlar o hook de commit, em vez de decidir sozinho.

### Avaliação do resultado

- **Funcionamento:** o endpoint faz o que a especificação pede. Os 5 exemplos do enunciado
  respondem como esperado, a suíte tem 28 testes passando, o `npm run fix` termina com 0 erros, o
  build de produção funciona e a documentação aparece na `/docs`. Os testes de mutação me dão
  confiança de que os testes verificam o comportamento de verdade.
- **Minha intervenção foi pequena:** o prompt inicial, a resposta ao checkpoint e, depois da
  entrega, pedidos de ajuste no repositório da disciplina. Da criação do fork ao push foram
  cerca de 40 minutos. O agente fez o resto e, quando eu pedi, também os commits.
- **Limitações:**
  - O endpoint valida só o formato e não informa se a placa existe.
  - O commit de lint e os arquivos de diário impediriam um PR direto no upstream. Isso foi
    aceitável aqui, porque não haveria PR.
- **O que eu faria diferente:**
  - Pedir desde o plano casos de teste para as âncoras das regex.
  - Pedir que o agente medisse o lint do `main` antes de planejar.
  - Manter os diários numa branch separada da feature.
