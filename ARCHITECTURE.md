# Arquitetura

> Mapa do projeto: **quem chama quem**. O padrão vale para todo projeto de API.
> A spec de cada projeto só registra o que **muda** (seção "Exceções"). O resto continua igual.
> Atualize este arquivo ao fim de cada tarefa.

## Padrão (API)
```
rota → middleware → controller → service → repository → banco
```

| Camada | Pasta | Faz | NÃO faz |
|---|---|---|---|
| rota | `src/routes` | Liga um endereço a um controller | Regra de negócio |
| middleware | `src/middleware` | Passos antes do controller (autenticação, validação) e o tratamento de erros | Regra de negócio |
| controller | `src/controllers` | Lê a requisição, chama o service, monta a resposta | Falar com o banco |
| service | `src/services` | Regra de negócio | Conhecer HTTP (request/response) |
| repository | `src/repositories` | Consultas ao banco | Regra de negócio |

**Regra de dependência:** cada camada só importa a camada logo abaixo. O lint trava isso (`no-restricted-imports` por pasta, configurado no projeto).

## Erros
- Existe **sempre** um middleware de erros (`src/middleware/error-handler.ts`, modelo em `~/.claude/kit/error-handler.express.ts`), registrado por último.
- É o **único** lugar que responde a erros. As outras camadas deixam o erro subir.
- Captura-se nas **bordas** (middleware de erros, loops de bots e jobs). No meio, só captura quem consegue recuperar ou acrescentar contexto. **Nunca engolir erro.**
- Callstack: aparece na resposta **somente** com `NODE_ENV=development`. Em qualquer outro ambiente, o usuário recebe só mensagem genérica e `errorId`. A callstack completa **sempre** vai para o log do servidor com o mesmo `errorId`.

## Exceções desta spec
> Preencha só o que for diferente do padrão. Se não houver exceção, escreva "Nenhuma".

- **Duas pastas na raiz:** a API fica em `api/` (as pastas das camadas ficam em `api/src/...`) e o front fica em `web/` (React + Vite). Motivo: o mesmo projeto tem API e front.
- **Camada `db`** (`api/src/db`): só a conexão com o PostgreSQL (`pg`). O `repository` é o único que a importa.
- **Front (`web/`):** `componente → função de chamada HTTP (fetch) → API`. O front nunca importa código de `api/`, só fala por HTTP (o lint trava).
- **Montagem (`api/src/app.ts`, `api/src/server.ts`):** ficam fora das camadas e podem importar todas. `server.ts` cria pool → repository → dependências; `app.ts` liga middleware, rota e controller.
- **`api/src/errors` e `api/src/config`:** pastas de apoio sem camada. `DomainError` é usado pelo service e pelo middleware de erros.

## Mapa de arquivos
| Arquivo | Papel | Chama | É chamado por |
|---|---|---|---|
| `api/src/services/normalizeCpf.ts` | Deixa só os dígitos do CPF | — | `isValidCpf` |
| `api/src/services/isValidCpf.ts` | Confere tamanho, sequência repetida e dígitos verificadores | `normalizeCpf` | `parseReservationBody` |
| `api/src/services/isCalendarDate.ts` | Confere `YYYY-MM-DD` e se a data existe no calendário | — | `parseReservationBody` |
| `api/src/services/getTodayInSaoPaulo.ts` | Data de hoje (`YYYY-MM-DD`) no fuso `America/Sao_Paulo` | `Intl.DateTimeFormat` | `server.ts` |
| `api/src/db/createPool.ts` | Cria o pool do `pg` com listener de `error` (banco reiniciando não derruba a API) | `pg` | `server.ts` testes |
| `api/src/db/applyMigrations.ts` | Executa os `.sql` de `db/migrations/` em ordem | `pg` | `server.ts` `setupTestDatabase` |
| `api/src/db/readTestDatabaseUrl.ts` | URL do banco de testes (`TEST_DATABASE_URL` ou padrão) | — | `setupTestDatabase`, testes de integração |
| `api/src/db/setupTestDatabase.ts` | `globalSetup` do Vitest: aplica as migrations no banco de testes | `createPool`, `applyMigrations` | Vitest |
| `api/src/repositories/createReservationRepository.ts` | `findTakenTables`, `insertReservation` e `hasReservationForCpf`; traduz violação de UNIQUE em `table_taken`/`cpf_taken` | `pg` (pool) | `createReservation` |
| `api/src/errors/domainError.ts` | `DomainError` com `code` de negócio | — | `createReservation`, `mapKnownError` |
| `api/src/services/listFreeTables.ts` | Mesas de 1 a `totalTables` sem as ocupadas, em ordem | — | `createReservation` |
| `api/src/services/createReservation.ts` | Regra: data não no passado, primeira mesa livre, tenta a próxima na corrida, CPF repetido vira erro (também em data lotada) | `listFreeTables`, `normalizeCpf`, repository | `createPostReservation` |
| `api/src/middleware/mapKnownError.ts` | Traduz `DomainError`, `ZodError` e erros 4xx do `express.json()` (JSON malformado, corpo grande, charset) em status + `{ code, message }` | `DomainError`, `zod` | `errorHandler` |
| `api/src/middleware/error-handler.ts` | Único lugar que responde a erros: conhecidos via `mapKnownError`, resto 500 com `errorId` | `mapKnownError` | app registrado por último |
| `api/src/controllers/parseReservationBody.ts` | Valida o corpo com `zod` (`nome`, `cpf`, `"data"`) e devolve `ReservationRequest` | `isValidCpf`, `isCalendarDate` | `createPostReservation` |
| `api/src/config/readEnvironment.ts` | Lê e valida `PORT`, `DATABASE_URL`, `TOTAL_MESAS`, `CORS_ORIGIN` | — | `server.ts` |
| `api/src/controllers/createPostReservation.ts` | Handler de `POST /reservas`: valida o corpo, chama o service, responde `201 { id, mesa, data }` | `parseReservationBody`, `createReservation` | `app.ts` (via rota) |
| `api/src/routes/createReservationRoutes.ts` | Liga `POST /reservas` ao handler | — | `app.ts` |
| `api/src/middleware/createAllowSiteOrigin.ts` | CORS mínimo para `CORS_ORIGIN`; `OPTIONS` → 204 | — | `app.ts` |
| `api/src/app.ts` | Monta o Express: CORS → `express.json()` → rotas → `errorHandler` | middleware, rota, controller | `server.ts`, `app.test.ts` |
| `api/src/server.ts` | Entrada (`npm run api:dev`): ambiente, migrations, pool, repository, `listen` | `readEnvironment`, `db`, repository, `getTodayInSaoPaulo`, `createApp` | Node |
| `api/src/testing/createMemoryRepository.ts` | Só para testes: repository em memória com as duas unicidades | — | testes do service e do app |
| `web/src/main.tsx` | Entrada do front: monta `ReservationForm` | `ReservationForm` | `web/index.html` |
| `web/src/ReservationForm.tsx` | Tela: nome, CPF com máscara, data (mín. hoje em SP), botão, mensagem `role="status"` | `formatCpfMask`, `requestReservation` | `main.tsx` |
| `web/src/formatCpfMask.ts` | Máscara progressiva `000.000.000-00` | — | `ReservationForm` |
| `web/src/requestReservation.ts` | `POST ${VITE_API_URL}/reservas`; nunca lança, devolve `{ success, ... }` | `fetch`, `describeReservationError` | `ReservationForm` |
| `web/src/describeReservationError.ts` | Código da API → mensagem em português | — | `requestReservation` |
| `e2e/reservation.spec.ts` | E2E: preencher a tela → "Mesa N reservada"; CPF repetido → erro em português | tela + API reais | Playwright (`webServer` sobe API na 3100 e front na 5174) |

## Decisões importantes
- 2026-12-19: PostgreSQL com `UNIQUE (data, mesa)` e `UNIQUE (data, cpf)`. Motivo: o banco garante que não haja reserva duplicada, mesmo com pedidos ao mesmo tempo.
- 2026-12-19: Número de mesas em `TOTAL_MESAS` (padrão 10), só no service. Motivo: mudar o número de mesas sem migration.
- 2026-12-19: Spec em `docs/superpowers/specs/2026-12-19-reserva-de-mesa-design.md`.

## Glossário
- **Reserva:** uma mesa ocupada o dia inteiro em uma data, por um CPF.
- **Mesa livre:** mesa (1 a `TOTAL_MESAS`) sem reserva naquela data. A API escolhe a de menor número.
