# Regras do projeto

> Regras que o lint NÃO consegue travar. As que o lint trava estão em `eslint.config.mjs` e `tsconfig.json`.
> Mantenha este arquivo curto: regras em texto dependem do julgamento do agente e podem ser ignoradas.

## Antes de dizer "pronto"
- Rode `npm run db:up` (sobe o PostgreSQL no Docker) e depois `npm run check`. Só avance com tudo verde.
- Se o lint reclamar, **refatore o código**. Nunca desative a regra nem relaxe o limite.
- Consulte o Context7 para qualquer biblioteca antes de escrever código com ela.

## Estrutura do código
- **Imports relativos, sem alias.** Não crie `paths` no tsconfig. O nome importado é o mesmo nome da função.
- **Export nomeado, uma função principal por arquivo.** Nome do arquivo e da função dizem a mesma coisa.
  Padrão: `export function ordenarNomes(nomes: string[]): string[] { ... }` (camelCase, tipo de retorno declarado).
- **Retorno antecipado.** Trate o caso especial no começo da função e saia (`if (!x) { return ...; }`). Evite `else`.
- **Programação defensiva nas bordas:** valide entrada externa (corpo da requisição, variáveis de ambiente, API de terceiros).
  Dentro do código tipado, confie nos tipos. Não crie checagem para algo que o tipo já garante.
- **Return curto:** uma linha. Calcule antes e dê um nome ao resultado (`const resumoAgente = ...; return resumoAgente;`).
  Nunca `resultado` genérico, o nome diz o que é.
- **Laços:** `for` e `for...of`. Use `map`/`filter` só para gerar uma lista nova. Evite `forEach` e `while`.
  `for...in` quase nunca: use `Object.entries()`. (O lint avisa. A decisão sobre `forEach` ainda está em discussão.)
- **Sem ternário** em funções (liberado em JSX). Use `if`.
- **`if` sempre com chaves.**
- **Nomes:** camelCase em variáveis e funções; `UPPER_CASE` em constantes; componentes React em PascalCase.
  Campos do JSON da API e colunas do banco podem ser `snake_case` (`agent_id`). Converta ao ler: `const agentId = row.agent_id;`.
- **Nome diz o que faz, em palavras-chave.** Função = verbo + objeto: `findAgentsByName`, `createAdminUser`.
  Variável = o que ela guarda: `agentSummary`, não `data`, `info`, `temp`, `result`. Sem abreviações (`query`, não `q`).
  Callbacks de `map`/`filter` também têm nome descritivo. O lint confere formato e tamanho; **o significado é com você**.
- **Uma função, uma responsabilidade (SRP).** Se o nome precisa de "And" ou "Or" (`validateAndSave`), são duas funções.
- **Uma operação por linha.** Não aninhe chamadas dentro de objetos. Dê um nome a cada passo.
- **`map`/`filter` com mais de 3 linhas no corpo:** extraia para uma função com nome.
- **Nome de tipo não repete o nome da função.** Até 3 parâmetros, use parâmetros simples.
- **Comentários só para problemas específicos** e soluções não óbvias. Explicam o PORQUÊ, nunca repetem o código.
  Filtro novo em repositório: uma linha dizendo o que faz.

## Testes e PRs
- **Teste e código em arquivos separados:** `ordenarNomes.ts` e `ordenarNomes.test.ts`.
- **PR pequeno, uma coisa só.** Um PR por tarefa do plano. Limite: ~400 linhas alteradas (`sh scripts/check-pr-size.sh`).
- **Commits em ordem:** primeiro `test:` (o teste que falha), depois `feat:` ou `fix:` (o código que o faz passar). Tudo no mesmo PR.
- Use `.github/pull_request_template.md` e preencha todos os campos.

## Erros
- **Sempre** existe um middleware de erros. Ele é o único que responde a erros.
- **Capture nas bordas** (middleware de erros, loops de bots e jobs). No meio só se for recuperar ou acrescentar contexto.
- **Nunca engolir erro:** nada de `catch` vazio, nada de `catch` que só registra e segue como se nada tivesse acontecido.
- No `catch`, o parâmetro se chama `error`.
- **Callstack só para o dev:** na resposta HTTP apenas com `NODE_ENV=development`. Nos outros ambientes, o usuário recebe
  mensagem genérica e `errorId`. A callstack completa sempre vai para o log do servidor com o mesmo `errorId`.
  Nunca mostre callstack no front-end para o usuário final.

## Simplicidade
- Não adicione dependência nova sem perguntar ao dono do projeto e explicar o motivo.
- Prefira a solução mais simples que passe nos testes. Sem abstração "para o futuro".
- Sem classes que só têm métodos estáticos. Use funções.

## Arquitetura
- O fluxo e as camadas estão em `ARCHITECTURE.md`. **Leia antes de codar.**
- Cada camada só chama a camada logo abaixo. Exceções da spec ficam registradas em `ARCHITECTURE.md`.
- Ao terminar cada tarefa: atualize `ARCHITECTURE.md` e explique em até 5 linhas **o que foi criado e quem chama quem**.

## Subir uma camada
Se o dono do projeto fizer o mesmo comentário de revisão **duas vezes**, a regra está baixa demais:
proponha transformá-la em regra de lint (se for verificável) ou em teste.
