# Reserva de Mesa: Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (escolhido pelo dono no `/criar-projeto`, Fase 4) to implement this plan task-by-task, com TDD. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** API `POST /reservas` que reserva a primeira mesa livre numa data, mais um front de uma tela que a chama.

**Architecture:** API Express em `api/src` com as camadas de `ARCHITECTURE.md` (rota → controller → service → repository → db). PostgreSQL garante a unicidade (`UNIQUE (data, mesa)`, `UNIQUE (data, cpf)`). Front React + Vite em `web/`, que só fala com a API por HTTP.

**Tech Stack:** Node 26 (roda `.ts` direto, sem build), TypeScript, Express 5, `pg`, `zod`, PostgreSQL (Docker), React + Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-reserva-de-mesa-design.md`. Leia também `ARCHITECTURE.md` e `CLAUDE.md` antes de começar.

## Global Constraints

- `npm run check` verde ao fim de cada tarefa. Lint bloqueou? **Refatore**; nunca desative regra nem aumente limite.
- Um PR por tarefa (branch `task-N-nome`), commit `test:` primeiro e `feat:`/`fix:` depois; `sh scripts/check-pr-size.sh` ≤ 400 linhas antes de abrir. Se não houver remote no GitHub, pergunte ao dono antes da Tarefa 1.
- Dependências permitidas (aprovadas no design): `express`, `pg`, `zod`, `react`, `react-dom`, `vite`, `@vitejs/plugin-react` e seus `@types`. **Qualquer outra (cors, supertest, tsx, dotenv…): pergunte antes.**
- Consulte o Context7 antes de usar cada biblioteca.
- Uma função principal por arquivo, export nomeado, nome do arquivo = nome da função.
- `TOTAL_MESAS` padrão `10`. Fuso para "hoje": `America/Sao_Paulo`. CPF guardado só com 11 dígitos.
- Códigos de erro (exatos): `DADOS_INVALIDOS` (400), `DATA_NO_PASSADO` (400), `CPF_JA_RESERVADO` (409), `SEM_MESA_DISPONIVEL` (409). Corpo de erro: `{ "code", "message" }` (+ `errorId` nos 500).
- O lint proíbe o identificador `data` (`id-denylist`): no JSON use chave entre aspas (`{ "data": date }`); no código use `date`.
- Imports relativos com extensão `.ts` (o Node 26 roda `.ts` direto; ajuste no tsconfig na Tarefa 1).
- Ao fim de cada tarefa: atualize o "Mapa de arquivos" do `ARCHITECTURE.md`.

## Review Focus

1. **Mesmo CPF com e sem máscara** (`123.456.789-09` e `12345678909`) na mesma data → o segundo recebe `409 CPF_JA_RESERVADO`. Teste na Tarefa 4.
2. **Duas pessoas pedindo a última mesa ao mesmo tempo** → uma recebe `201`, a outra `409 SEM_MESA_DISPONIVEL` (nunca 500). Teste na Tarefa 3.
3. **Data que existe no formato mas não no calendário** (`2026-02-30`) ou **corpo malformado** (JSON inválido, `cpf` numérico, campo ausente) → `400 DADOS_INVALIDOS`, nunca 500. Testes nas Tarefas 1 e 6.
4. **Servidor em UTC perto da meia-noite** (`2026-12-20T01:30Z` = 22h30 do dia 19 em SP) → "hoje" é `2026-12-19`, e reservar para o dia 19 é aceito. Teste na Tarefa 2.
5. **Nome só com espaços** → `400 DADOS_INVALIDOS`. Teste na Tarefa 6.

---

### Task 1: CPF e data de calendário (funções puras)

**Files:**
- Create: `api/src/services/normalizeCpf.ts`, `api/src/services/isValidCpf.ts`, `api/src/services/isCalendarDate.ts` (+ `.test.ts` de cada)
- Delete: `api/src/services/checkGate.ts`, `api/src/services/checkGate.test.ts`
- Modify: `tsconfig.json` (adicionar `"allowImportingTsExtensions": true` e `"erasableSyntaxOnly": true`, para o Node rodar `.ts` direto; imports relativos com `.ts`)

**Interfaces:**
- Produces: `normalizeCpf(cpf: string): string` (remove tudo que não é dígito); `isValidCpf(cpf: string): boolean` (aceita com/sem máscara); `isCalendarDate(text: string): boolean` (`YYYY-MM-DD` e data real).

- [ ] **Step 1: Testes que falham**

```ts
expect(normalizeCpf("123.456.789-09")).toBe("12345678909");
expect(isValidCpf("123.456.789-09")).toBe(true);
expect(isValidCpf("12345678909")).toBe(true);
expect(isValidCpf("12345678900")).toBe(false);   // dígito verificador errado
expect(isValidCpf("111.111.111-11")).toBe(false); // sequência repetida
expect(isValidCpf("1234567890")).toBe(false);     // 10 dígitos
expect(isCalendarDate("2026-12-24")).toBe(true);
expect(isCalendarDate("2028-02-29")).toBe(true);  // bissexto
expect(isCalendarDate("2026-02-30")).toBe(false);
expect(isCalendarDate("24/12/2026")).toBe(false);
```

- [ ] **Step 2:** `npx vitest run api/src/services` → FAIL (módulos não existem).
- [ ] **Step 3:** Implementar. Dígitos verificadores: algoritmo padrão (pesos 10..2 e 11..2, resto `< 2` → 0). `isCalendarDate`: regex `^\d{4}-\d{2}-\d{2}$` + conferir que `new Date(text + "T00:00:00Z")` devolve o mesmo ano/mês/dia em UTC.
- [ ] **Step 4:** apagar `checkGate*`; `npm run check` → verde.
- [ ] **Step 5:** commits `test: validação de CPF e data` e `feat: validação de CPF e data`; PR.

### Task 2: "Hoje" em São Paulo

**Files:**
- Create: `api/src/services/getTodayInSaoPaulo.ts` (+ `.test.ts`)

**Interfaces:**
- Produces: `getTodayInSaoPaulo(now: Date): string` → `YYYY-MM-DD` no fuso `America/Sao_Paulo`.

- [ ] **Step 1: Testes**

```ts
expect(getTodayInSaoPaulo(new Date("2026-12-20T01:30:00Z"))).toBe("2026-12-19");
expect(getTodayInSaoPaulo(new Date("2026-12-19T15:00:00Z"))).toBe("2026-12-19");
expect(getTodayInSaoPaulo(new Date("2026-12-20T03:00:00Z"))).toBe("2026-12-20");
```

- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** `Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" })` (o `en-CA` já formata `YYYY-MM-DD`).
- [ ] **Step 4:** `npm run check` → verde.
- [ ] **Step 5:** commits `test:` / `feat:`; PR.

### Task 3: Banco e repository

**Files:**
- Create: `docker-compose.yml`, `docker/init-test-db.sql`, `.env.example`, `api/src/db/migrations/001_create_reservas.sql`, `api/src/db/createPool.ts`, `api/src/db/applyMigrations.ts`, `api/src/db/setupTestDatabase.ts`, `api/src/repositories/createReservationRepository.ts` (+ `.test.ts`)
- Modify: `vitest.config.ts` (`globalSetup: ["api/src/db/setupTestDatabase.ts"]`), `package.json` (deps `pg` e dev `@types/pg`; script `db:up` = `docker compose up -d --wait`)

**Interfaces:**
- Produces:
  - `createPool(connectionString: string): Pool`
  - `applyMigrations(pool: Pool): Promise<void>` (executa os `.sql` de `migrations/` em ordem; idempotente com `create table if not exists`)
  - `type Reservation = { id: number; name: string; cpf: string; date: string; table: number }`
  - `type NewReservation = Omit<Reservation, "id">`
  - `type InsertOutcome = { kind: "created"; reservation: Reservation } | { kind: "table_taken" } | { kind: "cpf_taken" }`
  - `type ReservationRepository = { findTakenTables(date: string): Promise<number[]>; insertReservation(reservation: NewReservation): Promise<InsertOutcome> }`
  - `createReservationRepository(pool: Pool): ReservationRepository`

Tabela `reservas`: `id serial primary key`, `nome text not null`, `cpf char(11) not null`, `data date not null`, `mesa smallint not null check (mesa >= 1)`, `criado_em timestamptz not null default now()`, constraints nomeadas `reservas_data_mesa_key UNIQUE (data, mesa)` e `reservas_data_cpf_key UNIQUE (data, cpf)`. Compose: `postgres:17`, usuário/senha/banco `restaurante`, porta 5432; `init-test-db.sql` cria `restaurante_test`. Testes usam `TEST_DATABASE_URL` (padrão `postgres://restaurante:restaurante@localhost:5432/restaurante_test`). O `globalSetup` aplica migrations e falha com mensagem clara ("rode npm run db:up") se o banco não responder. Datas: leia `data` como texto (`to_char(data, 'YYYY-MM-DD')`) para não sofrer com fuso.

- [ ] **Step 1: Testes de integração** (`truncate reservas` em `beforeEach`)

```ts
test("insere e devolve a reserva criada")         // outcome.kind === "created", reservation.table === 1, date === "2026-12-24"
test("lista as mesas ocupadas da data")           // após inserir mesas 1 e 3 em 2026-12-24 → [1, 3]; em 2026-12-25 → []
test("mesa repetida na mesma data → table_taken")
test("CPF repetido na mesma data → cpf_taken")
test("corrida: duas inserções da mesma mesa ao mesmo tempo → uma created, uma table_taken")  // Promise.all
```

- [ ] **Step 2:** `npm run db:up && npx vitest run api/src/repositories` → FAIL.
- [ ] **Step 3:** Implementar. `insertReservation` captura só o erro do `pg` com `code === "23505"` e traduz pelo `constraint` (`reservas_data_mesa_key` → `table_taken`, `reservas_data_cpf_key` → `cpf_taken`); qualquer outro erro sobe.
- [ ] **Step 4:** `npm run check` → verde (com o banco de pé). Documente no `CLAUDE.md`, seção "Antes de dizer pronto": "rode `npm run db:up` antes do `check`".
- [ ] **Step 5:** commits `test:` / `feat:`; PR.

### Task 4: Regra de reserva (service)

**Files:**
- Create: `api/src/errors/domainError.ts`, `api/src/services/createReservation.ts` (+ `.test.ts`)

**Interfaces:**
- Consumes: `ReservationRepository`, `Reservation`, `InsertOutcome` (Tarefa 3); `normalizeCpf` (Tarefa 1).
- Produces:
  - `type DomainErrorCode = "DADOS_INVALIDOS" | "DATA_NO_PASSADO" | "CPF_JA_RESERVADO" | "SEM_MESA_DISPONIVEL"`
  - `class DomainError extends Error { readonly code: DomainErrorCode }` (construtor `(code, message)`; campo declarado no corpo, sem parameter property, por causa do type stripping do Node)
  - `type ReservationRequest = { name: string; cpf: string; date: string }` (já validado)
  - `type ReservationDependencies = { repository: ReservationRepository; totalTables: number; today: () => string }`
  - `createReservation(request: ReservationRequest, dependencies: ReservationDependencies): Promise<Reservation>`

Regra: `date < today()` → `DATA_NO_PASSADO`. Mesas livres = `1..totalTables` sem as ocupadas, em ordem crescente. Para cada mesa livre: insere; `created` → devolve; `table_taken` → tenta a próxima; `cpf_taken` → `CPF_JA_RESERVADO`. Acabaram as mesas → `SEM_MESA_DISPONIVEL`. CPF passa por `normalizeCpf` antes de inserir. Testes com repository falso em memória (um `Map` que respeita as duas unicidades).

- [ ] **Step 1: Testes**

```ts
test("reserva a mesa 1 quando tudo está livre")
test("pula as ocupadas: com 1 e 2 ocupadas, reserva a 3")
test("com as 10 mesas ocupadas → DomainError SEM_MESA_DISPONIVEL")
test("CPF já reservado na data → CPF_JA_RESERVADO")
test("CPF com máscara e sem máscara são a mesma pessoa → CPF_JA_RESERVADO")
test("data de ontem → DATA_NO_PASSADO; data de hoje é aceita")   // today: () => "2026-12-19"
test("corrida: findTakenTables diz livre, mas insert da mesa 1 dá table_taken → reserva a 2")
test("respeita totalTables: com totalTables 2 e mesas 1 e 2 ocupadas → SEM_MESA_DISPONIVEL")
```

- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Implementar (extraia funções se o lint de complexidade reclamar, por exemplo `listFreeTables`).
- [ ] **Step 4:** `npm run check` → verde.
- [ ] **Step 5:** commits `test:` / `feat:`; PR.

### Task 5: Erros HTTP no error-handler

**Files:**
- Modify: `api/src/middleware/error-handler.ts`, `package.json` (dep `zod`)
- Create: `api/src/middleware/error-handler.test.ts`

**Interfaces:**
- Consumes: `DomainError` (Tarefa 4).
- Produces: o error-handler responde `DomainError` → status pela tabela de códigos e `{ code, message }`; `ZodError` → `400 { code: "DADOS_INVALIDOS", message }`; erro de JSON malformado do `express.json()` (`type === "entity.parse.failed"`) → `400 DADOS_INVALIDOS`; resto → 500 como hoje (com `errorId`, stack só em `development`).

- [ ] **Step 1: Testes** (chame `errorHandler` com `request`/`response` falsos e confira `status` e `json`)

```ts
test("DomainError CPF_JA_RESERVADO → 409 { code, message }")
test("DomainError SEM_MESA_DISPONIVEL → 409")
test("DomainError DATA_NO_PASSADO → 400")
test("ZodError → 400 DADOS_INVALIDOS")
test("JSON malformado → 400 DADOS_INVALIDOS")
test("erro desconhecido fora de development → 500 sem stack, com errorId")
```

- [ ] **Step 2:** rodar → FAIL. **Step 3:** Implementar (extraia `mapKnownError(error: unknown): KnownErrorResponse | undefined` para caber nos limites). **Step 4:** `npm run check` → verde. **Step 5:** commits; PR.

### Task 6: Rota, controller, app e servidor

**Files:**
- Create: `api/src/controllers/parseReservationBody.ts` (+ `.test.ts`), `api/src/controllers/createPostReservation.ts`, `api/src/routes/createReservationRoutes.ts`, `api/src/middleware/createAllowSiteOrigin.ts`, `api/src/config/readEnvironment.ts` (+ `.test.ts`), `api/src/app.ts`, `api/src/server.ts`, `api/src/app.test.ts`
- Modify: `package.json` (script `api:dev` = `node --env-file-if-exists=.env api/src/server.ts`)

**Interfaces:**
- Consumes: `createReservation`, `ReservationDependencies` (Tarefa 4); `isValidCpf`, `isCalendarDate` (Tarefa 1); `getTodayInSaoPaulo` (Tarefa 2); `createPool`, `createReservationRepository` (Tarefa 3); `errorHandler` (Tarefa 5).
- Produces:
  - `parseReservationBody(body: unknown): ReservationRequest` (zod: `nome` texto com `trim`, mínimo 1; `cpf` texto que passa em `isValidCpf`; `"data"` texto que passa em `isCalendarDate`; lança `ZodError`)
  - `createPostReservation(dependencies: ReservationDependencies): RequestHandler` → `201 { "id", "mesa", "data" }`
  - `createReservationRoutes(postReservation: RequestHandler): Router` → `POST /reservas`
  - `createAllowSiteOrigin(origin: string): RequestHandler` (cabeçalhos `Access-Control-Allow-Origin`, `-Methods: POST`, `-Headers: Content-Type`; responde `204` ao `OPTIONS`). Sem pacote `cors`.
  - `type Environment = { port: number; databaseUrl: string; totalTables: number; corsOrigin: string }`
  - `readEnvironment(env: NodeJS.ProcessEnv): Environment` (`PORT` padrão 3000, `TOTAL_MESAS` padrão 10, inteiro ≥ 1, `DATABASE_URL` e `CORS_ORIGIN` obrigatórios; inválido → lança erro com o nome da variável)
  - `createApp(dependencies: ReservationDependencies, corsOrigin: string): Express` (`express.json()`, CORS, rotas, `errorHandler` por último)
  - `server.ts`: lê o ambiente, aplica migrations, cria o pool/repository, `today: () => getTodayInSaoPaulo(new Date())`, sobe o app.

- [ ] **Step 1: Testes** (`app.test.ts`: `createApp` com repository falso, `app.listen(0)` + `fetch`, sem supertest)

```ts
test("POST /reservas válido → 201 { id, mesa: 1, data }")
test("nome só com espaços → 400 DADOS_INVALIDOS")
test("cpf numérico (12345678909 sem aspas) → 400")
test("data 2026-02-30 → 400")
test("corpo que não é JSON → 400")
test("segunda reserva do mesmo CPF na data → 409 CPF_JA_RESERVADO")
test("OPTIONS /reservas → 204 com Access-Control-Allow-Origin")
// readEnvironment.test.ts
test("aplica padrões PORT 3000 e TOTAL_MESAS 10")
test("TOTAL_MESAS 'abc' ou '0' → erro citando TOTAL_MESAS")
test("sem DATABASE_URL → erro citando DATABASE_URL")
```

- [ ] **Step 2:** rodar → FAIL. **Step 3:** Implementar. **Step 4:** `npm run check` → verde e teste manual: `npm run api:dev` + `curl -X POST localhost:3000/reservas -H "Content-Type: application/json" -d '{"nome":"Ana","cpf":"12345678909","data":"<amanhã>"}'` → 201. **Step 5:** commits; PR (se passar de 400 linhas, divida em 6a: parse + config; 6b: app + servidor).

### Task 7: Front (tela de reserva)

**Files:**
- Create: `web/index.html`, `web/vite.config.ts`, `web/src/vite-env.d.ts`, `web/src/main.tsx`, `web/src/ReservationForm.tsx`, `web/src/formatCpfMask.ts`, `web/src/describeReservationError.ts`, `web/src/requestReservation.ts` (+ `.test.ts` das três funções)
- Modify: `web/tsconfig.json` (`"types": ["vite/client"]`), `package.json` (deps `react`, `react-dom`; dev `vite`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`; script `web:dev` = `vite web`)
- Delete: `web/src/gateMessage.ts`

**Interfaces:**
- Produces:
  - `formatCpfMask(text: string): string` (só dígitos, máx. 11, formata progressivo `000.000.000-00`)
  - `describeReservationError(code: string): string`
  - `type ReservationOutcome = { ok: true; table: number; date: string } | { ok: false; message: string }`
  - `requestReservation(form: { name: string; cpf: string; date: string }, apiUrl: string): Promise<ReservationOutcome>` (POST `${apiUrl}/reservas`; nunca lança: falha de rede vira `{ ok: false, message }`)

Mensagens (exatas): `CPF_JA_RESERVADO` → "Este CPF já tem uma reserva nesta data."; `SEM_MESA_DISPONIVEL` → "Não há mesas livres nesta data."; `DATA_NO_PASSADO` → "Escolha uma data a partir de hoje."; `DADOS_INVALIDOS` → "Confira nome, CPF e data."; outro/rede → "Não foi possível reservar agora. Tente novamente.". Sucesso: "Mesa {N} reservada para {DD/MM}!".

Tela conforme o esboço da spec: título "Reserve sua mesa", campos Nome, CPF (com máscara), Data (`<input type="date" min={hoje}>`), botão "Reservar" (desabilitado enquanto envia), mensagem de resultado (`role="status"`). `VITE_API_URL` padrão `http://localhost:3000`. Visual limpo, CSS simples num `<style>` ou arquivo `.css`.

- [ ] **Step 1: Testes** (Vitest)

```ts
expect(formatCpfMask("123")).toBe("123");
expect(formatCpfMask("1234567")).toBe("123.456.7");
expect(formatCpfMask("12345678909")).toBe("123.456.789-09");
expect(formatCpfMask("123.456.789-0999")).toBe("123.456.789-09");
expect(describeReservationError("SEM_MESA_DISPONIVEL")).toBe("Não há mesas livres nesta data.");
expect(describeReservationError("XYZ")).toBe("Não foi possível reservar agora. Tente novamente.");
// requestReservation com fetch falso (vi.stubGlobal): 201 → { ok: true, table: 3, date }; 409 → mensagem; fetch rejeita → mensagem genérica
```

- [ ] **Step 2:** rodar → FAIL. **Step 3:** Implementar funções e componente. **Step 4:** `npm run check` → verde; abrir `npm run web:dev` com a API de pé e reservar uma vez manualmente. **Step 5:** commits; PR.

### Task 8: E2E do fluxo principal

**Files:**
- Create: `e2e/reservation.spec.ts`
- Modify: `playwright.config.ts` (`webServer` com dois itens: API `npm run api:dev` em `http://localhost:3000` com `DATABASE_URL` = banco de teste e `CORS_ORIGIN=http://localhost:5173`; front `npm run web:dev` em `http://localhost:5173`; `use.baseURL` = front)
- Delete: `e2e/gate.spec.ts`

- [ ] **Step 1: Teste**

```ts
test("cliente reserva uma mesa", async ({ page }) => {
  // CPF válido gerado no teste e data aleatória daqui a 1–3 anos, para não colidir com execuções anteriores
  await page.goto("/");
  await page.getByLabel("Nome").fill("Ana Silva");
  await page.getByLabel("CPF").fill(cpfValido);
  await page.getByLabel("Data").fill(dataFutura);
  await page.getByRole("button", { name: "Reservar" }).click();
  await expect(page.getByRole("status")).toHaveText(/Mesa \d+ reservada para/);
});
test("mesmo CPF na mesma data mostra o erro em português")  // segunda tentativa → "Este CPF já tem uma reserva nesta data."
```

- [ ] **Step 2:** `npx playwright test` → FAIL até a config estar certa; ajustar; → PASS.
- [ ] **Step 3:** `npm run check` → verde. **Step 4:** atualizar `ARCHITECTURE.md` (mapa de arquivos completo). **Step 5:** commits; PR.
