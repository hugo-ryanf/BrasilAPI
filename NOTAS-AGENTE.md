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
  usuário). Não há `engine-strict`, então o install não bloqueou; nenhum aviso `EBADENGINE`
  apareceu no trecho capturado (só as últimas 25 linhas da saída foram guardadas — [CONFIRMAR]
  se houve aviso no início).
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
