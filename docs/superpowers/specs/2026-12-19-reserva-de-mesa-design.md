# API de Reserva de Mesa: Design

**Data:** 2026-12-19
**Status:** aguardando aprovação

## Intenção (o porquê)

Um restaurante real precisa que seus clientes reservem uma mesa pelo site. Este projeto contém a API e um front simples que a chama. A API só cria reservas e garante que ninguém fique com uma mesa já ocupada.

## Estrutura

- `api/`: API Express (Node puro, TypeScript, ESM).
- `web/`: front React + Vite + TypeScript.
- Um único `package.json` na raiz com o script `check` (`eslint . && tsc --noEmit && vitest run && playwright test`). O `tsconfig` da API usa `nodenext`; o do front usa `moduleResolution: bundler` *(como dividir os tsconfigs fica para quem constrói)*.

## Front (uma tela)

```
┌──────────────────────────────────┐
│  🍽️  Reserve sua mesa            │
│  Nome  [______________________]  │
│  CPF   [___.___.___-__]          │
│  Data  [📅 24/12/2026]           │
│        [  Reservar  ]            │
│  ✅ Mesa 3 reservada para 24/12! │
│  ❌ Não há mesas livres nessa data│
└──────────────────────────────────┘
```

- Máscara de CPF ao digitar; seletor de data bloqueia dias passados (mínimo = hoje).
- Botão desabilitado enquanto envia.
- Mensagens de erro em português, mapeadas pelos códigos da API (`CPF_JA_RESERVADO`, `SEM_MESA_DISPONIVEL`, `400`).
- URL da API via `VITE_API_URL`.
- Teste E2E (Playwright) do fluxo principal: preencher → ver "Mesa N reservada".
- Visual limpo e simples; sem logo/nome do restaurante por enquanto.

## Objetivos

- Cliente informa **nome, CPF e data** e recebe o **número da mesa** reservada.
- A API escolhe a **primeira mesa livre** (menor número) naquela data.
- O restaurante tem **10 mesas** (número fixo, configurável via `TOTAL_MESAS`, padrão `10`).
- Uma reserva ocupa a mesa **o dia inteiro** (não há horário).
- **Um CPF só pode ter uma reserva por data.**

## Não-objetivos (por enquanto)

- Listar, consultar, editar ou cancelar reservas.
- Escolha de mesa pelo cliente, horários, número de pessoas.
- Autenticação, painel do restaurante, envio de e-mail/SMS.

## Anti-objetivos (seria falha mesmo "funcionando")

- Duas reservas na mesma mesa e data, inclusive com pedidos simultâneos.
- Reservas perdidas ao reiniciar o servidor.
- Vazar callstack/detalhes internos em produção.

## Contrato

`POST /reservas`

```json
{ "nome": "Ana Silva", "cpf": "12345678909", "data": "2026-12-24" }
```

| Situação | Status | Corpo |
|---|---|---|
| Reservado | `201` | `{ "id": 1, "mesa": 3, "data": "2026-12-24" }` |
| Dados inválidos (nome vazio, CPF inválido, data mal formatada ou no passado) | `400` | erro padrão do error-handler |
| CPF já tem reserva nessa data | `409` | erro padrão, código `CPF_JA_RESERVADO` |
| Todas as mesas ocupadas nessa data | `409` | erro padrão, código `SEM_MESA_DISPONIVEL` |

## Regras de validação

- **nome:** texto, obrigatório, sem espaços nas pontas, não vazio.
- **cpf:** aceita com ou sem máscara (`123.456.789-09` ou `12345678909`); é guardado só com dígitos; dígitos verificadores conferidos; rejeita sequências repetidas (`111.111.111-11`).
- **data:** formato `YYYY-MM-DD`; não pode ser anterior a hoje, considerando o fuso `America/Sao_Paulo` *(decisão minha)*. Hoje é permitido.

## Abordagens consideradas

| Opção | Prós | Contras | Decisão |
|---|---|---|---|
| **A) PostgreSQL** | Robusto, aceito em qualquer hospedagem, regras de unicidade no banco | Precisa de Postgres rodando (Docker local) | **Escolhida pelo dono** |
| B) SQLite | Zero instalação, também garante unicidade | Muitas hospedagens apagam o disco ao reiniciar | Descartada |
| C) Memória | Mais simples | Perde reservas ao reiniciar | Descartada (anti-objetivo) |

## Decisões de como construir

- **TypeScript**, Node puro (sem bundler), ESM, kit em `~/.claude/kit/`.
- **Express** com o `error-handler` do kit registrado por último.
- **Camadas** conforme `ARCHITECTURE.md` (padrão, com repository).
- **Concorrência:** tabela `reservas` com `UNIQUE (data, mesa)` e `UNIQUE (data, cpf)`. O serviço calcula a primeira mesa livre e insere; se o insert violar `UNIQUE (data, mesa)` (corrida), tenta a próxima mesa livre. Violação de `UNIQUE (data, cpf)` vira `409 CPF_JA_RESERVADO`.
- **Postgres local** via `docker-compose.yml`; conexão por `DATABASE_URL`.

## Deixado para quem constrói (decisões minhas, podem ser trocadas)

- Driver: `pg` (node-postgres) com SQL direto e uma migration SQL simples.
- Validação de entrada com `zod`.
- Testes: serviço com repositório falso (unitário); repositório e rota contra Postgres real do Docker (integração).
- Tabela: `id serial`, `nome text`, `cpf char(11)`, `data date`, `mesa smallint check (mesa >= 1)`, `criado_em timestamptz default now()`. O limite superior fica só no serviço (`TOTAL_MESAS`), para mudar o número de mesas sem migration.
- Na corrida pela mesa, o serviço tenta no máximo `TOTAL_MESAS` vezes antes de responder `SEM_MESA_DISPONIVEL`.
- CORS liberado para a origem do site via variável `CORS_ORIGIN`.
