# NOTAS-AGENTE — Atividade 04 (BrasilAPI · endpoint de placa)

Diário de bordo do agente de codificação. Atualizado ao fim de cada etapa.
Horários em America/Fortaleza (-03:00), data 2026-11-27.

- **Ferramenta:** Claude Code (CLI), Windows 11, shell Git Bash
- **Modelo:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Repositório:** fork `hugo-ryanf/BrasilAPI`, branch `feat/placa`

---

## Etapa 0 — Ambiente (08:14–08:20)

### Pedido
Fork de `BrasilAPI/BrasilAPI` em `hugo-ryanf` via `gh`, clone com histórico completo, branch
`feat/placa`, Node 20 só neste projeto, `npm install`, `npm run dev` em segundo plano na
porta 3000 e rodar só os testes de CPF.

### O que foi feito / comandos e resultados
| Hora | Comando | Resultado |
|---|---|---|
| 08:14 | `gh auth status` | autenticado como `hugo-ryanf` (keyring) |
| 08:14 | `gh repo fork BrasilAPI/BrasilAPI --clone=false` | fork criado: https://github.com/hugo-ryanf/BrasilAPI |
| 08:14 | `git clone https://github.com/hugo-ryanf/BrasilAPI.git` | clone completo, **1035 commits** em `main` (sem `--depth`) |
| 08:14 | `git remote add upstream https://github.com/BrasilAPI/BrasilAPI.git` | `origin` = fork, `upstream` = original |
| 08:14 | `git checkout -b feat/placa` | branch criada |
| 08:14 | `node -v` | **v24.13.1** (fora da faixa do CLAUDE.md) |
| 08:14 | `which nvm fnm volta` | nenhum gerenciador de versão instalado |
| 08:15 | download de `node-v20.20.2-win-x64.zip` de nodejs.org + `sha256sum -c` contra `SHASUMS256.txt` | checksum **OK**; extraído em `~/.node-portable/` |
| 08:15 | `source ~/.node-portable/use-node20.sh && node -v && npm -v` | **v20.20.2 / npm 10.8.2** |
| 08:15–08:18 | `npm install` (em segundo plano) | exit 0 · 799 pacotes em ~3 min · `husky install` configurou `core.hooksPath=.husky` · avisos de depreciação (eslint 8.57.1) · `npm audit`: 46 vulnerabilidades (4 low, 7 moderate, 29 high, 6 critical) — pré-existentes, não tratadas (fora do escopo; “não adicionar dependências”) |
| 08:18 | `npm run dev` (em segundo plano) | `ready - started server on 0.0.0.0:3000` |
| 08:19 | `curl /api/status/v1` | HTTP 200 — primeira compilação sob demanda levou **10,6 s** |
| 08:19 | `npx vitest run tests/cpf-v1.test.js --coverage.enabled=false` | **4/4 passed** em 2,38 s |
| 08:19 | `curl` em `/api/cpf/v1/{540.831.800-13, 00000000000, 123}` | 200 `{cpf, isValid:true, rf:0, ufs:["RS"]}` · 200 `{isValid:false}` · 400 `{message, type:"bad_request", name:"BadRequestError"}` |

**Leitura do resultado:** “4/4 passed” é otimista. Os curls provam que **2 dos 4 testes do
CPF não verificam nada**: “CPF válido com formatação” recebe 200, então o `catch` (onde estão
os `expect`) nunca roda; “CPF inválido (valor) 00000000000” espera 400, mas a API devolve
200 `{isValid:false}` — de novo o `catch` não roda. Sem `expect.assertions(N)`, o Vitest
dá esses testes como aprovados. O ambiente funciona; a cobertura real do CPF é menor do que
parece.

**Por que não `npm test`:** o script roda `kill-port 3000` antes e sobe outro `next`; com o
dev server já em segundo plano, rodo o Vitest direto. Desliguei o coverage só nessa execução
para a saída ficar focada (no `vite.config.js` ele está ligado por padrão).

### Decisões
- **Node 20 portátil em vez de nvm:** não havia nvm/fnm/volta. O `nvm-windows` troca o Node
  globalmente (symlink), o que contraria “só neste projeto”. Optei pelo zip oficial do Node
  20 LTS (checksum verificado), ativado por um script que só faz `export PATH=...` no shell
  atual (`~/.node-portable/use-node20.sh`). O Node 24 do sistema continua intacto.
- **Upstream configurado** como remote `upstream` (útil para rebase; nenhum PR será aberto).

### Divergências / coisas inesperadas
- **Versão do Node:** `CLAUDE.md` diz `Node >=20 <22` e `.nvmrc` diz `20`, mas
  `package.json` declara `"engines": { "node": "24.x" }`. Segui o CLAUDE.md (instrução do
  usuário). Não há `engine-strict`, então o install não bloqueou. O aviso `EBADENGINE` não
  apareceu no trecho capturado (só as últimas 25 linhas foram guardadas), mas foi **confirmado
  depois** com `npm install --dry-run`: `npm warn EBADENGINE … package: 'brasilapi@1.0.0',
  required: { npm: '>=10', node: '24.x' }, current: { node: 'v20.20.2' }` — aviso só, sem bloqueio.
- **Hook do Claude Code no repo:** `.claude/settings.json` registra um hook `PreToolUse`
  com caminho absoluto `/Users/cora/git/BrasilAPI/.claude/hooks/pre-merge-check.sh`
  (máquina de um mantenedor). Nesta máquina o caminho não existe; o hook só intercepta
  `gh pr merge`, que não será usado. Não alterado.

---

## Etapa 1 — Plano / checkpoint (08:20–08:25)

### Pedido
Ler CLAUDE.md, CONTRIBUTING.md, docs/ENDPOINT_GUIDE.md, o endpoint de CPF (rota, serviço,
teste) e `testCorsForRoute`; escrever `PLANO-AGENTE.md` (arquivos, JSON, casos de teste,
riscos) sem código; commit; resumo de 10 linhas; esperar o ok.

### O que foi feito
- Lidos também: `app.js`, `errors/BaseError.js`, `errors/BadRequestError.js`,
  `middlewares/errorHandler.js`, `services/getJsonDoc.js`, `pages/docs/doc/cpf.json`,
  `pages/docs/doc/basic_info.json`, `tests/helpers/server/setup.js`, `tests/docs-spec-refs.test.js`.
- **Estilo de nomes de campo** (script Node sobre `components.schemas` de todos os
  `pages/docs/doc/*.json`): **157 campos snake_case** (maioria em português: `razao_social`,
  `cotacao_compra`) × **15 camelCase** (`isValid` do CPF, `codigoFipe` da FIPE…). → proposta
  `placa` / `padrao` / `placa_equivalente`.
- **Tipos de erro** (`grep "type: '...'"` em `services/` e `pages/api/`): predomina snake_case
  (`validation_error`, `bad_request`, `not_found`). → `BadRequestError` com defaults
  (`name: 'BadRequestError'`, `type: 'bad_request'`).
- **Import do helper de CORS:** todos os testes reais usam `./helpers/cors`; não existe
  `tests/helpers/index.js`.
- **Redoc / `x-tagGroups`:** `basic_info.json` define grupos; o CPF não está em nenhum.

### Erro encontrado e corrigido: CRLF no checkout (08:20–08:22)
- `npx eslint . --ext .js` no repo **limpo** → **19.638 problemas**, quase todos
  `prettier/prettier: Delete ␍`.
- Causa (`git config --show-origin core.autocrlf`): `C:/Program Files/Git/etc/gitconfig` →
  `core.autocrlf=true` (padrão do Git para Windows). `git ls-files --eol app.js` →
  `i/lf w/crlf`: índice em LF, disco em CRLF. `.editorconfig` e `.prettierrc` exigem LF.
- Correção (só neste clone): `git config --local core.autocrlf false`,
  `git rm --cached -r -q . && git reset --hard -q HEAD` (backup do `PLANO-AGENTE.md`,
  não rastreado, feito antes no scratchpad). Depois: `i/lf w/lf`.
- Resultado: **19.638 → 604 problemas** (589 erros, 15 warnings).

### Achado que bloqueia: lint pré-existente no upstream
- Os 589 erros restantes estão em 13 arquivos de `tests/` de outros domínios + `vite.config.js`
  (14 arquivos); os 15 warnings são `no-console` em 5 arquivos de teste.
  `git ls-files --eol | grep i/crlf` → `tests/ibpt-v1.test.js` e
  `tests/pages/api/cptec/v1/cidade/[name].test.js` estão **commitados com CRLF**.
- `npx eslint . --ext .js --fix-dry-run` → alteraria 14 arquivos e sobrariam **6 erros não
  corrigíveis automaticamente** (detalhes na seção 6 do PLANO).
- Implicação: o hook `pre-commit` (`lint-staged` → `npm run fix` → `eslint . --fix` no repo
  todo) vai falhar em qualquer commit com `.js`. Levado ao checkpoint com duas opções.

### Divergências adicionais (código × CLAUDE.md)
- `pages/api/cpf/v1/[cpf].js`: o primeiro `BadRequestError` tem `type` e `name` **trocados**
  (`type: 'BadRequestError', name: 'bad_request'`); o segundo está certo.
- `tests/cpf-v1.test.js` “CPF inválido (valor) 00000000000”: teste vazio (ver Etapa 0).
- Import de CORS: CLAUDE.md usa `'../helpers'`, o guia usa `'../helpers/cors'` — ambos
  quebrariam a partir de `tests/`. Sigo o código real (`'./helpers/cors'`).
- Estrutura do service: CLAUDE.md mostra `services/{domínio}/`; o guia diz
  `services/{dominio}.js`, com pasta só para múltiplos sub-serviços. Sigo o guia (pedido explícito).
- CLAUDE.md exige “`npm run fix` sem erros restantes”, mas o `main` do upstream não passa.

### Checkpoint — resposta do usuário (08:28)
O usuário escolheu a opção **A** do lint (commit separado) e aprovou o formato do JSON, a tag
`PLACA` em “Geral” e a normalização permissiva.

---

## Etapa 1.5 — Lint pré-existente (opção A) (08:28–08:33)

### O que foi feito
| Hora | Ação | Resultado |
|---|---|---|
| 08:29 | `npm run fix` | 14 arquivos alterados automaticamente; **6 erros restantes** |
| 08:30 | `tests/cep-v1.test.js`: removido `import { testCorsForRoute }` sem uso | `no-unused-vars` resolvido |
| 08:30 | `tests/cpetc/previsao-v1.test.js`: teste comentado (`/* test(...) */`) → `test.skip(...)`, TODO mantido | `@vitest/no-commented-out-tests` resolvido |
| 08:30 | `tests/docs-spec-refs.test.js`: `for (const v of ...) walk(v)` → `Object.values(obj).forEach((v) => walk(v))` | `no-restricted-syntax` resolvido |
| 08:30 | `tests/ibpt-v1.test.js`: removidas 3 cópias **idênticas** de “UF válida: PR” (ncm, nbs, lc116) | 3× `@vitest/no-identical-title` resolvidos; 29 → 26 testes |
| 08:31 | `npm run fix` | **0 erros**, 15 warnings (`no-console`, pré-existentes), exit 0 |
| 08:31 | `npx vitest run tests/docs-spec-refs.test.js` | 1/1 passed |
| 08:32 | `npx vitest list <cada teste alterado>` | todos coletam; `previsao-v1` coleta 0 (ver abaixo) |

### Achado: suítes do CPTEC sempre puladas (pré-existente)
`tests/cpetc/*.test.js` usam `describeIf(shouldSkipTests)` com `shouldSkipTests = true` no topo
e só mudam o valor dentro de um `beforeAll`. O `describeIf` é avaliado **na coleta**, antes do
`beforeAll` rodar → sempre `describe.skip`. Prova: `vitest list tests/cpetc/aeroporto-v1.test.js`
(arquivo que não toquei) também coleta 0. Não corrigido (fora do escopo; mudaria comportamento).

### Decisões
- Correções manuais mínimas, sem mudar o que cada teste verifica.
- `tests/ibpt-v1.test.js` e `tests/pages/api/cptec/v1/cidade/[name].test.js` estavam
  commitados com CRLF; o commit os normaliza para LF, por isso o diff deles é o arquivo inteiro.
- Commit `1431485` — primeiro commit com `.js`; o hook `lint-staged` rodou e **passou**.

---

## Etapa 2 — Serviço (08:33–08:35)

### Pedido
Serviço de placa em `services/` com funções puras para normalizar, identificar o padrão e
converter; testar no terminal com os exemplos; commit.

### O que foi feito
`services/placa.js` (arquivo único, conforme o guia), exportando:
- `normalizarPlaca(placa)` — `String(placa ?? '')`, remove `[\s-]`, maiúsculas **só em `a–z`**.
- `identificarPadrao(placa)` — `'antigo'` (`/^[A-Z]{3}[0-9]{4}$/`), `'mercosul'`
  (`/^[A-Z]{3}[0-9][A-Z][0-9]{2}$/`) ou `null`.
- `converterPlaca(placa, padrao = identificarPadrao(placa))` — troca o 5º caractere
  (0–9 ↔ A–J); Mercosul com K–Z → `null`.
- `consultarPlaca(entrada)` — orquestra; lança `BadRequestError` (defaults
  `name: 'BadRequestError'`, `type: 'bad_request'`) com mensagem
  `Placa <normalizada|(vazia)> inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).`
- Constantes exportadas `PADRAO_ANTIGO` / `PADRAO_MERCOSUL`.

### Comandos e resultados
| Hora | Comando | Resultado |
|---|---|---|
| 08:34 | `npx vite-node <scratchpad>/teste-placa.mjs` (20 entradas + ida-e-volta 0..9) | todos conforme a especificação — tabela abaixo |
| 08:34 | `npx eslint services/placa.js` | 0 problemas |

| Entrada | Resultado |
|---|---|
| `ABC1234`, `abc-1234`, `ABC 1234` | antigo → `ABC1C34` |
| `ABC1C34`, `abc1c34` | mercosul → `ABC1234` |
| `ABC1K34` | mercosul → `null` |
| `ABC1034` ↔ `ABC1A34`, `ABC1934` ↔ `ABC1J34` | limites corretos |
| `AB12345`, `" "`, `""`, `ABC123`, `ABC12345`, `ABC@1234`, `ABC.1234`, `1BC1234`, `ABCD234`, `abı1234` | `BadRequestError 400 bad_request` |
| `converterPlaca(converterPlaca('ABC1{d}34'))` para d = 0..9 | `true` |

### Decisões
- **Maiúsculas só para ASCII:** `'ı'.toUpperCase() === 'I'`, então um `toUpperCase()` genérico
  aceitaria `abı1234` como `ABI1234`. Com `.replace(/[a-z]/g, …)` o caractere permanece e a
  validação o rejeita (testado).
- **Funções síncronas:** não há I/O; o handler usa o retorno direto.
- **Mensagem com a placa normalizada** (como o CPF faz com o CPF formatado); entrada vazia
  aparece como `(vazia)`.
- Teste rápido via `vite-node` (já vem com o Vitest — nenhuma dependência nova) porque o
  serviço usa ESM e o alias `@/`, que o `node` puro não resolve.

### O que deu errado
- Um script de apoio (resumo do relatório JSON do ESLint) falhou duas vezes: as barras
  invertidas `\\` se perdiam entre o Git Bash e o Node (`SyntaxError`). Contornei com
  `String.fromCharCode(92)`. Não afetou o projeto.
- Primeira versão da mensagem de erro tinha um template literal quebrado em 3 linhas
  (difícil de ler); refatorado para `const placaExibida = placa || '(vazia)'`.

Commit: `c9da84e feat(placa): adiciona serviço de validação e conversão de placas` (hook passou).

---

## Etapa 3 — Rota, testes e documentação (08:36–08:38)

### Pedido
Rota `pages/api/placa/v1/[placa].js` no padrão do CLAUDE.md; depois **dois subagentes em
paralelo** — um escreve `tests/placa-v1.test.js`, outro `pages/docs/doc/placa.json` (OpenAPI
3.0, `ErrorMessage` nos erros); rodar os testes novos com o servidor ligado e corrigir até
passarem; `npm run fix` sem erro; commit.

### Rota (agente principal)
`pages/api/placa/v1/[placa].js`: `app().get(getPlaca)`; o handler lê `request.query.placa`,
chama `consultarPlaca` e responde `status(200).json(data)`. **Sem try/catch** — o
`BadRequestError` lançado pelo serviço vira rejeição da função `async` e o `next-connect`
entrega ao `errorHandler`. Não importa `BadRequestError` (o template do CLAUDE.md importa,
mas aqui ficaria sem uso e o ESLint acusaria `no-unused-vars`).

Smoke test com `curl` (08:37):
| URL | Resultado |
|---|---|
| `/api/placa/v1/ABC1234`, `abc-1234`, `ABC%201234` | 200 `{"placa":"ABC1234","padrao":"antigo","placa_equivalente":"ABC1C34"}` |
| `/api/placa/v1/ABC1C34` | 200 `{"placa":"ABC1C34","padrao":"mercosul","placa_equivalente":"ABC1234"}` |
| `/api/placa/v1/ABC1K34` | 200 `{… "placa_equivalente":null}` |
| `/api/placa/v1/AB12345`, `%20`, `ABC%401234` | 400 `{"message":"Placa … inválida. …","type":"bad_request","name":"BadRequestError"}` |
| `/api/placa/v1/` | **308** (redirect do Next que remove a barra final) — o plano previa 404; corrigido aqui |
| headers de `ABC1234` | `Access-Control-Allow-Origin: *`, `Cache-Control: max-age=0, s-maxage=86400, stale-while-revalidate, public` (cache padrão de 24h do `app()`) |

### `basic_info.json` (agente principal, em paralelo aos subagentes)
`"PLACA"` adicionado ao grupo `"Geral"` de `x-tagGroups` (aprovado no checkpoint).

### Subagentes (disparados em paralelo às 08:38, tipo `general-purpose`, em segundo plano)
Os dois receberam prompts autocontidos (começam sem o contexto desta conversa) com:
o contrato exato do endpoint (JSON de sucesso/erro), os arquivos a ler, o único arquivo que
podem criar, proibições (não rodar `git`, não rodar `npm test` — `kill-port 3000` derrubaria o
servidor —, não adicionar dependências, não tocar em outros arquivos) e um comando de
verificação obrigatório antes de terminar.
- **Subagente de testes** — escrever `tests/placa-v1.test.js` com os 16 casos do plano;
  import `./helpers/cors` (avisado de que o CLAUDE.md e o guia estão errados nesse ponto);
  sucesso com `toEqual` no objeto inteiro; erro com `rejects.toMatchObject`; proibido `expect`
  em `catch` (citando o teste do CPF); títulos únicos (`@vitest/no-identical-title`).
  Verificação: `npx vitest run tests/placa-v1.test.js` + `npx eslint tests/placa-v1.test.js`.
- **Subagente de docs** — escrever `pages/docs/doc/placa.json`: tag `PLACA`, path
  `/placa/v1/{placa}`, schema local `PlacaInfo` (`placa`, `padrao` com `enum`,
  `placa_equivalente` `nullable`), 3 exemplos na 200, 400 com `$ref` ao `ErrorMessage` global
  (sem redeclará-lo), checar colisão de nomes de schema (o `lodash.merge` sobrescreveria).
  Verificação: `JSON.parse` + `npx vitest run tests/docs-spec-refs.test.js`.

### Retorno dos subagentes
**Docs** (13 tool calls, ~98 s): criou `placa.json` (tag `PLACA`; `summary` + `description` em
markdown com as regras e a ressalva de que a equivalência é regra de conversão, não histórico;
parâmetro `placa` obrigatório com `example`; 200 com `$ref: PlacaInfo` e `examples` nomeados —
antigo, Mercosul, Mercosul sem equivalente; 400 com `$ref: ErrorMessage`; `PlacaInfo` com
`required` nos 3 campos, `enum` em `padrao`, `nullable` em `placa_equivalente`). Decisões dele:
2 espaços (19 de 32 arquivos da pasta + `.editorconfig`), **sem `pattern`** no parâmetro (a API
aceita minúsculas/hífen/espaço, um regex estrito mentiria), sem 404/500 (o serviço não os
lança). Verificações dele: `JSON ok`, `docs-spec-refs` 1/1. Ele notou que `basic_info.json` já
tinha `PLACA` (eu tinha editado em paralelo) e não mexeu.

**Testes** (11 tool calls, ~119 s): criou `tests/placa-v1.test.js` com **22 testes** — 10 de
200 (`test.each`, `toEqual` no objeto inteiro), 8 de 400 (`rejects.toMatchObject` com `name`,
`type` e a **mensagem completa**; o caso `AB12345` também com
`rejects.toHaveProperty('response.data', {...})`, que compara por igualdade) e 4 de CORS do
`testCorsForRoute`. Nenhum `try/catch`. Primeira execução do ESLint dele: 6 erros de Prettier
(quebra de linha), corrigidos por ele antes de entregar. Verificou o endpoint com `curl` antes
de escrever os testes; nenhum problema no endpoint.

### Verificação pelo agente principal
| Hora | Comando | Resultado |
|---|---|---|
| 08:36 | li `placa.json` e `placa-v1.test.js` inteiros | conformes ao plano e às regras |
| 08:36 | `curl /docs` + leitura do `__NEXT_DATA__` | spec servida tem `/placa/v1/{placa}`, `PlacaInfo`, `ErrorMessage` global, tag `PLACA` no grupo `Geral` |
| 08:36 | `npx vitest run tests/placa-v1.test.js` | **22/22 passed** |
| 08:36 | **mutação 1:** `+ 1` na conversão antigo→Mercosul | **5 falharam** (exatamente os 5 casos antigo→Mercosul) |
| 08:37 | **mutação 2:** `if (!padrao)` → `if (false)` (validação desligada) | **8 falharam** (exatamente os 8 casos de 400) |
| 08:37 | `git checkout services/placa.js` + suíte de novo | 22/22 passed (serviço intacto) |
| 08:37 | `npm run fix` | 0 erros, 15 warnings (`no-console`, pré-existentes), exit 0 |
| 08:37 | `npx vitest run tests/docs-spec-refs.test.js` | 1/1 passed |

**Por que a mutação:** o CPF mostrou que “passed” não prova nada se o `expect` não roda. Quebrar o
código de propósito e ver os testes certos falharem prova que eles verificam o comportamento.

### Decisões
- `test.each` com `$descricao` nos títulos mantém títulos únicos (`@vitest/no-identical-title`).
- Coverage não foi medido: os testes são E2E contra o `next dev` (outro processo), então o
  istanbul do processo do Vitest não instrumenta o serviço — o número sairia 0% e enganaria.

Commit: `5b8f777 feat(placa): adiciona endpoint GET /api/placa/v1/{placa} com testes e documentação`.

---

## Etapa 4 — Revisão independente (08:39–08:47)

### Pedido
Subagente novo, que não viu a implementação, revisa a branch contra o CLAUDE.md e a seção
“Bloqueiam o merge”; corrigir o que ele encontrar; registrar o que foi apontado e o que mudou.

### Como o revisor foi configurado
Subagente `general-purpose`, em segundo plano (28 tool calls, ~346 s). O prompt **não** trazia
nenhuma conclusão minha nem a lista de divergências — só a descrição da feature (a mesma do
enunciado), os documentos a ler, o roteiro (`git log/diff main..feat/placa`, rodar testes,
`eslint` sem `--fix`, `curl` com entradas arriscadas, checklist item a item) e regras de
**somente leitura** (sem editar, sem `git` que altere estado, sem `npm run fix`, sem `npm test`).
Ao final ele confirmou `git status` limpo e HEAD intacta.

### O que ele apontou × o que mudou
Veredito dele: **“aprovaria com ressalvas”**. Checklist “Bloqueiam o merge”: os 7 itens
**passam** (compatibilidade, OpenAPI, testes 22/22, secrets, sem banco/serviço pago, ESLint
0 erros, Conventional Commits).

| # | Severidade (dele) | Achado | Decisão |
|---|---|---|---|
| 1 | BLOQUEANTE (fora da lista do CLAUDE.md) | `NOTAS-AGENTE.md` e `PLANO-AGENTE.md` na raiz não pertencem ao upstream | **Não aplicado.** São entregáveis pedidos explicitamente pelo usuário (“na raiz”, com commit); não haverá PR. Em um PR real, ficariam fora da branch |
| 2 | SUGESTÃO | commit `1431485` (lint de 14 arquivos alheios) fora do escopo; confirmou que as mudanças são seguras (`git diff -w`) e **descobriu que o CI do upstream só roda lint em `pages/ services/ lib/ util/ middlewares/ errors/`** (`.github/workflows/e2e-tests.yml:33`) — o erro só aparece no hook local | **Não aplicado.** Opção A escolhida pelo usuário no checkpoint. Achado do CI registrado |
| 3 | SUGESTÃO | testes passariam com código errado: tirar `$` de `REGEX_MERCOSUL` ou `^` de `REGEX_ANTIGO`, ou trocar a maiúscula ASCII por `toUpperCase()`, não derrubava nenhum teste | **Aplicado.** +6 casos de 400: `ABC1C345`, `XABC1234`, `XABC1C34`, `ab%C4%B11234` (`ı`), `ABC%091234` (tab), `ABC%C2%A01234` (NBSP). 22 → **28 testes** |
| 4 | NIT | `\s` remove tab, LF, NBSP, U+2003 e BOM — mais amplo que “hífen e espaço” | **Aplicado.** `/[\s-]/g` → `/[ -]/g`; doc do parâmetro atualizada |
| 5 | NIT | mensagem repete a entrada normalizada (`ABC1234.JSON`, caixa mista, `\u0000`, sem limite de tamanho — 8000 chars → corpo de 8131 bytes) | **Aplicado.** Mensagem fixa: `Placa inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).` (some o caso `(vazia)`); doc e testes atualizados |
| 6 | NIT | `consultarPlaca` sugere consulta a registro | **Aplicado.** Renomeada para `analisarPlaca` (serviço + handler) |
| 7 | NIT | `converterPlaca` exportada confia no `padrao` recebido (`converterPlaca('ABC1234','mercosul')` → `'ABC1-1534'`) | **Aplicado.** Parâmetro removido; a função identifica o padrão sozinha e devolve `null` se o formato for inválido |

Itens que ele conferiu sem problema: POST/PUT/DELETE/PATCH → 404 JSON (`onNoMatch`), HEAD 200,
OPTIONS 204; `?placa=XYZ9999` não sobrescreve o parâmetro da rota; `%2F` → 400; URL > 16 KB → 431
(Node, antes do handler); 400 também sai com `s-maxage=86400` (aceitável, função determinística).

### Verificação das correções
| Hora | Comando | Resultado |
|---|---|---|
| 08:45 | `npx vitest run tests/placa-v1.test.js` | **28/28 passed** |
| 08:45 | mutante: `REGEX_MERCOSUL` sem `$` | 1 falhou (`ABC1C345`) |
| 08:45 | mutante: `REGEX_ANTIGO` sem `^` | 1 falhou (`XABC1234`) |
| 08:46 | mutante: `.toUpperCase()` genérico | 1 falhou (`ı`) |
| 08:46 | mutante: `/[\s-]/g` de volta | 2 falharam (tab, NBSP) |
| 08:46 | restauração (`diff -q` contra backup) + suíte | idêntico; 28/28 passed |
| 08:46 | `npm run fix` | 0 erros, 15 warnings pré-existentes; reformatou `tests/placa-v1.test.js` (Prettier) |
| 08:46 | `docs-spec-refs` | 1/1 passed |
| 08:46 | `curl` `ABC1234`, `ABC1K34`, `AB12345`, `ABC%091234`, `ABC%00` | 200, 200, 400, 400, 400 — mensagem fixa |

### O que deu errado / lições
- Minha suíte inicial (e a verificação por mutação que eu mesmo fiz na Etapa 3) **não pegava**
  regex sem âncora: eu testei mutantes na conversão e na validação como um todo, não nas
  âncoras. O revisor independente, sem o meu viés, achou o buraco.
- O plano previa a mensagem com a placa (como o CPF); a revisão mostrou que repetir a entrada
  traz mais problema do que ajuda.

Commit: `3e74585 fix(placa): aplica achados da revisão independente`.

---

## Etapa 5 — Entrega (08:47–08:55)

### Pedido
`ALTERACOES.md` (o que foi adicionado, arquivos, build, testes), `RELATORIO-ATIVIDADE04.md`
(a partir destas notas, do `git log` e da sessão, com `[PREENCHER]` nas partes do aluno e
`[CONFIRMAR]` onde faltar evidência), push da branch para o fork e link.

### O que foi feito / comandos e resultados
| Hora | Comando | Resultado |
|---|---|---|
| 08:47 | `TaskStop` no `npm run dev` | o shell parou, mas o `node` filho (PID 11452) **continuou** na porta 3000 |
| 08:47 | `Get-CimInstance Win32_Process` (PID 11452) | linha de comando confirmou `...\BrasilAPI\node_modules\...\next` → `Stop-Process`; porta livre |
| 08:48–08:49 | `npm run build` | **exit 0** em ~52 s; rota `λ /api/placa/v1/[placa]` na saída |
| 08:49 | `npm start` + `curl` `ABC1234` / `ABC1K34` / `AB12345` | 200 / 200 / 400 com o contrato esperado; processo confirmado pela linha de comando e encerrado |
| 08:50 | `grep -n lint .github/workflows/e2e-tests.yml` | linha 33: `npx eslint pages/ services/ lib/ util/ middlewares/ errors/` — confirma o achado do revisor |
| 08:50–08:54 | `ALTERACOES.md` e `RELATORIO-ATIVIDADE04.md` escritos | rascunho do ALTERACOES feito no scratchpad durante a revisão (para não mexer no working tree que o revisor lia) |

### Decisões
- **Build verificado antes de documentar:** o enunciado só pedia `npm install` + `npm run dev`,
  mas o `ALTERACOES.md` cita `npm run build`; rodei para não documentar algo não testado. Parei o
  dev antes (os dois usam `.next`).
- **Antes de matar processos**, confirmei pela linha de comando que eram o `next` deste projeto.
- O relatório se apoia nestas notas, no `git log` e em saídas de comando; os poucos
  `[CONFIRMAR]` iniciais foram resolvidos na pós-entrega.

### Pós-entrega
- O aluno preencheu nome, matrícula e familiaridade (“tenho familiaridade com todas as
  tecnologias citadas”); o agente redigiu as seções “O que aprendi” e “Avaliação do resultado” a
  partir destas notas, a pedido do aluno, para revisão dele.
- Pendência `[CONFIRMAR]` resolvida: aviso `EBADENGINE` (reproduzido com
  `npm install --dry-run`).
