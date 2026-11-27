# ALTERAÇÕES — endpoint de placas de veículo (`feat/placa`)

## O que foi adicionado

Novo endpoint **`GET /api/placa/v1/{placa}`**. Ele valida o **formato** de uma placa de veículo
brasileira, identifica o padrão e devolve a placa equivalente no outro padrão.

| Padrão | Formato | Exemplo |
|---|---|---|
| Antigo | 3 letras + 4 números | `ABC1234` |
| Mercosul | 3 letras + 1 número + 1 letra + 2 números | `ABC1C34` |

- **Conversão:** só o 5º caractere muda, de número para letra (`0→A`, `1→B`, …, `9→J`) ou de letra
  para número. Uma placa Mercosul com 5º caractere de `K` a `Z` foi emitida já no Mercosul e não
  tem equivalente antigo; nesse caso `placa_equivalente` vem `null`.
- **Normalização da entrada:** hífens e espaços comuns (U+0020) são removidos em qualquer posição
  e as letras `a–z` viram maiúsculas antes da validação. Tab, NBSP, outros espaços Unicode e
  letras não ASCII (como `ı`) **não** são normalizados e a validação os rejeita.
- **Erro:** formato inválido → **400** com o `BadRequestError` do projeto. A mensagem é fixa e não
  repete a entrada.
- **Sem dependência externa:** o endpoint não chama API nem banco e não adiciona pacote novo. As
  respostas ficam em cache por 24 h (padrão do `app()`).
- **Limitação:** o endpoint valida só o formato. Ele não diz se a placa existe ou se pertence a
  algum veículo. Uma placa Mercosul com `A–J` pode ter sido emitida diretamente nesse padrão: o
  equivalente devolvido é a regra de conversão, não o histórico do veículo.

### Contrato

```jsonc
// 200
{ "placa": "ABC1234", "padrao": "antigo",   "placa_equivalente": "ABC1C34" }
{ "placa": "ABC1C34", "padrao": "mercosul", "placa_equivalente": "ABC1234" }
{ "placa": "ABC1K34", "padrao": "mercosul", "placa_equivalente": null }

// 400
{
  "message": "Placa inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).",
  "type": "bad_request",
  "name": "BadRequestError"
}
```

## Arquivos

### Novos
| Arquivo | Conteúdo |
|---|---|
| `services/placa.js` | Funções puras `normalizarPlaca`, `identificarPadrao`, `converterPlaca` e a função `analisarPlaca`, que lança `BadRequestError` |
| `pages/api/placa/v1/[placa].js` | Handler no padrão do CLAUDE.md (`app().get(...)`, sem try/catch) |
| `tests/placa-v1.test.js` | **28 testes E2E**: 10 de sucesso (200), 14 de erro (400) e 4 de CORS (`testCorsForRoute`) |
| `pages/docs/doc/placa.json` | Documentação OpenAPI 3.0: tag `PLACA`, schema `PlacaInfo`, `ErrorMessage` nos erros |

### Alterados
| Arquivo | Mudança |
|---|---|
| `pages/docs/doc/basic_info.json` | Tag `PLACA` incluída no grupo "Geral" de `x-tagGroups`. Sem isso o Redoc esconde o endpoint do menu |
| 13 arquivos em `tests/` e `vite.config.js` | Commit separado `1431485 style(tests): corrige erros de lint pré-existentes`. O `main` do upstream não passava em `npm run fix` (589 erros), o que travava o hook de pre-commit. O comportamento dos testes não muda (detalhes em `NOTAS-AGENTE.md`) |

### Registro do processo (não fazem parte da feature)
`NOTAS-AGENTE.md`, `PLANO-AGENTE.md`, `ALTERACOES.md` e `RELATORIO-ATIVIDADE04.md`. Num PR
real para o upstream, esses arquivos e o commit de lint ficariam de fora.

### Commits (`git log --oneline main..feat/placa`)
```
3e74585 fix(placa): aplica achados da revisão independente
5b8f777 feat(placa): adiciona endpoint GET /api/placa/v1/{placa} com testes e documentação
c9da84e feat(placa): adiciona serviço de validação e conversão de placas
1431485 style(tests): corrige erros de lint pré-existentes
22a0255 docs: adiciona PLANO-AGENTE.md e registra etapa 1 (plano)
069bba7 docs: registra etapa 0 (ambiente) em NOTAS-AGENTE.md
```
(o commit que adiciona estes documentos de entrega vem depois)

## Como fazer o build

Pré-requisitos: **Node 20** (o `CLAUDE.md` pede `>=20 <22` e o `.nvmrc` diz `20`) e npm 10 ou
mais novo. O `package.json` declara `engines.node: "24.x"`, mas o projeto foi testado com Node 20,
conforme o CLAUDE.md.

```bash
git clone https://github.com/hugo-ryanf/BrasilAPI.git
cd BrasilAPI
git checkout feat/placa

# Node 20 — escolha um:
nvm use                 # nvm (Linux/macOS): lê o .nvmrc
nvm install 20 && nvm use 20   # nvm-windows: não lê o .nvmrc
node -v                 # v20.x

npm install
npm run dev             # servidor de desenvolvimento em http://localhost:3000
```

Build de produção (opcional, verificado nesta entrega com Node 20.20.2: `npm run build` exit 0;
`npm start` serviu o endpoint):
```bash
npm run build
npm start               # http://localhost:3000
```
Não rode `npm run build` com o `npm run dev` ligado: os dois usam a mesma pasta `.next`.

> **Windows:** se o Git estiver com `core.autocrlf=true` (padrão do Git para Windows), o
> checkout vem com CRLF e o ESLint/Prettier acusa milhares de erros `Delete ␍`. Corrija só neste
> clone:
> ```bash
> git config core.autocrlf false
> git rm --cached -r -q . && git reset --hard -q HEAD
> ```

## Como testar

### Testes automatizados (com `npm run dev` rodando em outro terminal)

```bash
npx vitest run tests/placa-v1.test.js        # 28 testes do endpoint
npx vitest run tests/docs-spec-refs.test.js  # confere as $ref da documentação OpenAPI
npm run fix                                  # ESLint: deve terminar com 0 erros (há 15 warnings no-console pré-existentes)
```

Resultado esperado do primeiro comando:
```
Test Files  1 passed (1)
     Tests  28 passed (28)
```

`npm test` também funciona: ele sobe o servidor sozinho. Mas ele roda `kill-port 3000` antes,
derrubando o `npm run dev` que estiver aberto, e roda a suíte inteira, que chama APIs externas e é
lenta.

### Manual (navegador ou `curl`)

| URL | Status | Resposta esperada |
|---|---|---|
| http://localhost:3000/api/placa/v1/ABC1234 | 200 | `{"placa":"ABC1234","padrao":"antigo","placa_equivalente":"ABC1C34"}` |
| http://localhost:3000/api/placa/v1/abc-1234 | 200 | igual à anterior |
| http://localhost:3000/api/placa/v1/ABC%201234 | 200 | igual à anterior (espaço) |
| http://localhost:3000/api/placa/v1/ABC1C34 | 200 | `{"placa":"ABC1C34","padrao":"mercosul","placa_equivalente":"ABC1234"}` |
| http://localhost:3000/api/placa/v1/ABC1K34 | 200 | `{"placa":"ABC1K34","padrao":"mercosul","placa_equivalente":null}` |
| http://localhost:3000/api/placa/v1/AB12345 | 400 | `{"message":"Placa inválida. Use o padrão antigo (ABC1234) ou Mercosul (ABC1C34).","type":"bad_request","name":"BadRequestError"}` |
| http://localhost:3000/api/placa/v1/ABC%401234 | 400 | igual à anterior |

```bash
curl -i http://localhost:3000/api/placa/v1/ABC1234
curl -i http://localhost:3000/api/placa/v1/AB12345
```

### Documentação
Abra http://localhost:3000/docs. O endpoint aparece no menu em **Geral → PLACA**.
