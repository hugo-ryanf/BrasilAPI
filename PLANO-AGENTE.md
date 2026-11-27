# PLANO-AGENTE — `GET /api/placa/v1/{placa}`

Plano da Etapa 1 (checkpoint). Nenhum código escrito ainda.
Base: `CLAUDE.md`, `CONTRIBUTING.md`, `docs/ENDPOINT_GUIDE.md`, endpoint de CPF
(`pages/api/cpf/v1/[cpf].js`, `services/cpf/cpf.js`, `tests/cpf-v1.test.js`),
`tests/helpers/cors.js`, `app.js`, `errors/`, `middlewares/errorHandler.js`,
`services/getJsonDoc.js` e `pages/docs/doc/basic_info.json`.

## 1. Arquivos

### Criar
| Arquivo | Conteúdo |
|---|---|
| `services/placa.js` | Funções puras `normalizarPlaca`, `identificarPadrao`, `converterPlaca` e a orquestradora `consultarPlaca` (lança `BadRequestError`). Arquivo único porque o guia manda usar `services/{dominio}.js` e reservar `services/{dominio}/index.js` para múltiplos sub-serviços. |
| `pages/api/placa/v1/[placa].js` | Handler no padrão do CLAUDE.md: `app().get(handler)`, sem try/catch, `response.status(200).json(data)`. |
| `tests/placa-v1.test.js` | Testes E2E (lista na seção 3) + `testCorsForRoute`. |
| `pages/docs/doc/placa.json` | OpenAPI 3.0: tag `PLACA`, path `/placa/v1/{placa}`, schema local `PlacaInfo`, 400 com `$ref: ErrorMessage`. |

### Alterar (proposta — precisa do seu ok)
| Arquivo | Mudança |
|---|---|
| `pages/docs/doc/basic_info.json` | Incluir `"PLACA"` em um grupo de `x-tagGroups` (proposta: `"Geral"`). No Redoc, tags fora de qualquer grupo ficam **ocultas** do menu — o CPF, por exemplo, não está em nenhum grupo. Mudança só de documentação, compatível. |

## 2. Formato da resposta (200)

Os schemas OpenAPI existentes usam majoritariamente **snake_case em português**
(157 campos, ex.: `razao_social`, `cotacao_compra`, `codigo_municipio`) contra 15 em
camelCase (ex.: `isValid` do CPF, `codigoFipe` da FIPE). Proposta seguindo a maioria:

```json
// GET /api/placa/v1/abc-1234
{ "placa": "ABC1234", "padrao": "antigo", "placa_equivalente": "ABC1C34" }

// GET /api/placa/v1/ABC1C34
{ "placa": "ABC1C34", "padrao": "mercosul", "placa_equivalente": "ABC1234" }

// GET /api/placa/v1/ABC1K34
{ "placa": "ABC1K34", "padrao": "mercosul", "placa_equivalente": null }
```

- `placa`: entrada normalizada (maiúsculas, sem hífen/espaço).
- `padrao`: `"antigo"` | `"mercosul"`.
- `placa_equivalente`: string no outro padrão, ou `null` quando não existe (Mercosul com
  5º caractere K–Z). `null` em vez de omitir o campo: o contrato fica estável.

### Erro (400) — formato do `errorHandler` com `BadRequestError` padrão
```json
// GET /api/placa/v1/AB12345
{
  "message": "Placa AB12345 inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).",
  "type": "bad_request",
  "name": "BadRequestError"
}
```

## 3. Casos de teste (`tests/placa-v1.test.js`)

Estilo do CLAUDE.md: sucesso com `await axios.get(...)` + `expect` direto; erro com
`await expect(axios.get(...)).rejects.toMatchObject({ response: { status: 400, data: {...} } })`.
**Nenhum** `expect` dentro de `catch` (problema do teste do CPF).

| # | Entrada (URL) | Esperado |
|---|---|---|
| 1 | `ABC1234` | 200 · antigo · `ABC1C34` |
| 2 | `abc-1234` | 200 · igual ao #1 |
| 3 | `ABC1C34` | 200 · mercosul · `ABC1234` |
| 4 | `ABC1K34` | 200 · mercosul · `null` |
| 5 | `abc1c34` (minúscula Mercosul) | 200 · mercosul · `ABC1234` |
| 6 | `ABC%201234` (espaço) | 200 · antigo · `ABC1C34` |
| 7 | `ABC1034` ↔ `ABC1A34` | limites 0↔A |
| 8 | `ABC1934` ↔ `ABC1J34` | limites 9↔J |
| 9 | `AB12345` | 400 · `BadRequestError` / `bad_request` |
| 10 | `%20` (vazia após normalizar) | 400 |
| 11 | `ABC123` (curta demais) | 400 |
| 12 | `ABC12345` (longa demais) | 400 |
| 13 | `ABC%401234` (`@`) e `ABC.1234` (caracteres especiais) | 400 |
| 14 | `1BC1234` (número na posição de letra) | 400 |
| 15 | `ABCD234` (letra na posição de número) | 400 |
| 16 | `testCorsForRoute('/api/placa/v1/ABC1234')` | 4 testes de CORS do helper |

Import do helper: `import { testCorsForRoute } from './helpers/cors';` (ver divergência abaixo).

## 4. Riscos e pontos de atenção

1. **Entrada literalmente vazia** (`/api/placa/v1/`) não chega ao handler: o Next responde
   404 por falta de rota. O teste de "vazia" usa `%20`, que vira `""` depois de normalizado → 400.
2. **Normalização permissiva:** remover hífens/espaços em qualquer posição aceita
   `A-B-C 1234`. Alternativa mais estrita: aceitar separador só entre a 3ª e a 4ª posição.
   Vou com a permissiva (mais simples, cobre `ABC-1234` e `ABC 1234`), salvo sua objeção.
3. **Caracteres reservados na URL** (`/`, `?`, `#`) são cortados pelo cliente ou pelo
   roteador antes do handler — não dá para testá-los como "caractere especial" sem
   encoding; uso `@` e `.`.
4. **Só formato:** o endpoint valida formato, não a existência do veículo (nenhuma fonte
   pública gratuita confiável — e o projeto proíbe serviço pago/chave). A equivalência é a
   regra de conversão Mercosul, não uma consulta: uma placa Mercosul com A–J pode ter sido
   emitida diretamente nesse padrão. Isso vai na descrição do OpenAPI.
5. **Hook de pre-commit / `npm run fix` — CONFIRMADO, precisa de decisão (seção 6).**
6. **`npm test` executa `kill-port 3000`**: para não derrubar o servidor de dev, rodo os
   testes com `npx vitest run tests/placa-v1.test.js` e o `npm run dev` em segundo plano.
7. **Coverage** está ligado no `vite.config.js` (`reports/coverage`, já no `.gitignore`).

## 5. Divergências já identificadas (código/docs × CLAUDE.md)

| Onde | Divergência | Decisão |
|---|---|---|
| `package.json` | `engines.node: "24.x"` × CLAUDE.md `>=20 <22` × `.nvmrc` `20` | Node 20 (CLAUDE.md) |
| `pages/api/cpf/v1/[cpf].js` | try/catch genérico convertendo tudo em `InternalError` | Handler sem try/catch |
| `pages/api/cpf/v1/[cpf].js` | 1º `BadRequestError` tem `type`/`name` **trocados** (`type: 'BadRequestError', name: 'bad_request'`) | Usar defaults da classe |
| `tests/cpf-v1.test.js` | "CPF válido com formatação": `expect` só no `catch` → não roda no sucesso | `expect` fora de `catch` |
| `tests/cpf-v1.test.js` | "CPF inválido (valor) 00000000000": a API devolve 200 `{isValid:false}`, o `catch` nunca roda, o teste passa sem verificar nada | Erros via `rejects` |
| CLAUDE.md × guia × código | import do CORS: CLAUDE.md `'../helpers'`, guia `'../helpers/cors'`; nenhum resolve a partir de `tests/`. Código real: `'./helpers/cors'` | `'./helpers/cors'` (o do CLAUDE.md quebraria) |
| CLAUDE.md × guia | estrutura `services/{domínio}/` × `services/{dominio}.js` (pasta só p/ múltiplos sub-serviços) | arquivo único, conforme o guia (pedido explícito) |
| `basic_info.json` | CPF (e outras tags) fora de `x-tagGroups` | incluir PLACA num grupo |
| `.claude/settings.json` | hook com caminho absoluto `/Users/cora/...` | não alterado |
| CLAUDE.md × `main` do upstream | “`npm run fix` deve passar sem erros restantes”, mas o `main` não passa (seção 6) | decisão pendente |

## 6. Decisão pendente: lint pré-existente no upstream

Medido no `main` intocado (checkout em LF, ver NOTAS):
- `eslint . --ext .js` → **589 erros + 15 warnings**: erros em 13 arquivos de `tests/` de
  outros domínios + `vite.config.js`; warnings são `no-console`. Dois arquivos (`tests/ibpt-v1.test.js`,
  `tests/pages/api/cptec/v1/cidade/[name].test.js`) estão **commitados com CRLF**.
- `--fix-dry-run` → o `--fix` alteraria **14 arquivos alheios** e ainda sobrariam **6 erros
  não corrigíveis automaticamente**: `no-unused-vars` (cep-v1), `@vitest/no-commented-out-tests`
  (cpetc/previsao-v1), `no-restricted-syntax` (docs-spec-refs), 3× `@vitest/no-identical-title` (ibpt-v1).
- Consequência: o hook `pre-commit` (`lint-staged` → `npm run fix` = `eslint . --fix` no
  **repo todo**) **falha em qualquer commit que tenha `.js`**, e “`npm run fix` sem erro
  restante” é impossível sem mexer em arquivos fora do escopo.

| Opção | Como | Prós | Contras |
|---|---|---|---|
| **A — commit separado de lint (recomendada)** | Antes da Etapa 2, um commit `style(tests): corrige erros de lint pré-existentes` com o `npm run fix` + correção manual mínima dos 6 erros (sem mudar comportamento de teste) | Hook funciona sem bypass; `npm run fix` termina com 0 erros, como o CLAUDE.md exige; isolado num commit só, fácil de reverter | Diff do fork ganha 14 arquivos fora do tema (2 deles com diff inteiro por causa do CRLF→LF) |
| B — não tocar no upstream | Lint escopado aos nossos arquivos (0 erros) + prova de que o total global não aumenta; commits de `.js` com `--no-verify` | Diff limpo, só a feature | Bypass do hook; `npm run fix` continua falhando (bloqueador do CLAUDE.md não atendido) |
