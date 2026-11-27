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
