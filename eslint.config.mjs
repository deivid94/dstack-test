// Kit base v2: regras DETERMINÍSTICAS (o que o lint consegue travar).
// Fonte única: ~/.claude/kit/eslint.config.mjs. Copiada para cada projeto pelo /criar-projeto.
// Requer Node 20.11+ (import.meta.dirname). Pacotes: eslint, @eslint/js, typescript, typescript-eslint.
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

// ---------------------------------------------------------------------------
// Regras de sintaxe (no-restricted-syntax). Cada item: o que barrar + a mensagem
// que o agente vai ler ao falhar. Atenção: no-restricted-syntax NÃO mescla entre
// blocos; o último bloco que define a regra vence. Por isso montamos listas aqui.
// ---------------------------------------------------------------------------
const returnRules = [
  {
    selector: "ReturnStatement > ObjectExpression",
    message: "Não retorne objeto direto. Crie uma const com nome descritivo e retorne a const.",
  },
  {
    selector: "ReturnStatement > ArrayExpression",
    message: "Não retorne array direto. Crie uma const com nome descritivo e retorne a const.",
  },
];

const ternaryRule = {
  selector: "ConditionalExpression",
  message: "Evite ternário. Use if com retorno antecipado (early return).",
};

const loopRules = [
  {
    selector: "WhileStatement",
    message: "Evite while. Prefira for...of. Se for retry ou paginação, justifique com um comentário.",
  },
  {
    selector: "DoWhileStatement",
    message: "Evite do...while. Prefira for...of.",
  },
  {
    selector: "ForInStatement",
    message: "Evite for...in. Use for...of com Object.entries() ou Object.keys().",
  },
  {
    selector: "CallExpression[callee.property.name='forEach']",
    message: "Evite forEach (ele não espera await). Use for...of.",
  },
];

const exportRule = {
  selector: "ExportDefaultDeclaration",
  message: "Use export nomeado (export function nome), não export default.",
};

const catchRule = {
  selector: "CatchClause > Identifier.param[name!='error']",
  message: "No catch, nomeie o parâmetro como error.",
};

const baseRules = [...returnRules, ternaryRule, ...loopRules, exportRule, catchRule];
const tsxRules = baseRules.filter((rule) => rule !== ternaryRule); // JSX usa ternário para renderização condicional
const hookRules = baseRules.filter((rule) => !returnRules.includes(rule)); // hooks retornam objeto/array por convenção

const asRule = (list) => ["error", ...list];

// ---------------------------------------------------------------------------
// Nomes (@typescript-eslint/naming-convention). Regras:
//  - Código declarado por nós (variáveis, funções): camelCase. Constantes: UPPER_CASE.
//  - Campos de objeto (JSON da API, colunas do banco) NÃO são checados: podem ser snake_case.
//  - Função (.ts): 2 ou mais palavras (verbo + objeto) e sem "And"/"Or" no nome (SRP: uma coisa só).
//  - Componentes React (.tsx) podem ser PascalCase e ficam livres da regra de 2 palavras.
// ---------------------------------------------------------------------------
const FUNCTION_NAME_REGEX = "^(?!.*(?:And|Or)[A-Z])_?[a-z]+(?:[A-Z][a-z0-9]*)+$";

const functionNameCustom = { regex: FUNCTION_NAME_REGEX, match: true };

const namingTs = [
  { selector: "variable", format: ["camelCase", "UPPER_CASE"], leadingUnderscore: "allow" },
  {
    selector: "variable",
    types: ["function"],
    format: ["camelCase"],
    leadingUnderscore: "allow",
    custom: functionNameCustom,
  },
  {
    selector: "function",
    format: ["camelCase"],
    leadingUnderscore: "allow",
    custom: functionNameCustom,
  },
  { selector: "typeLike", format: ["PascalCase"] },
];

const namingTsx = [
  { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"], leadingUnderscore: "allow" },
  { selector: "function", format: ["camelCase", "PascalCase"], leadingUnderscore: "allow" },
  { selector: "typeLike", format: ["PascalCase"] },
];

// ---------------------------------------------------------------------------
// Regra de dependência entre camadas (no-restricted-imports por pasta).
// ---------------------------------------------------------------------------
const LAYERS = ["routes", "middleware", "controllers", "services", "repositories", "db"];

const forbiddenByLayer = {
  routes: ["services", "repositories", "db"],
  middleware: ["routes", "controllers", "services", "repositories", "db"],
  controllers: ["routes", "middleware", "repositories", "db"],
  services: ["routes", "middleware", "controllers", "db"],
  repositories: ["routes", "middleware", "controllers", "services"],
  db: ["routes", "middleware", "controllers", "services", "repositories"],
};

const layerMessage = (layer) =>
  `Camada "${layer}" não pode importar esta camada. Veja a regra de dependência em ARCHITECTURE.md.`;

function layerRules() {
  const blocks = LAYERS.map((layer) => {
    const patterns = [{ group: forbiddenByLayer[layer].map((target) => `**/${target}/**`), message: layerMessage(layer) }];
    if (layer === "services" || layer === "repositories") {
      // Service e repository não conhecem HTTP.
      patterns.push({ group: ["express"], message: `Camada "${layer}" não conhece HTTP (express).` });
    }
    const block = { files: [`api/src/${layer}/**/*.ts`], rules: { "no-restricted-imports": ["error", { patterns }] } };
    return block;
  });
  const webBlock = {
    files: ["web/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: ["**/api/**"], message: "O front fala com a API só por HTTP, nunca importando o código dela." }] }],
    },
  };
  return [...blocks, webBlock];
}

export default defineConfig([
  {
    ignores: ["**/dist/**", "**/build/**", "coverage/**", "**/node_modules/**", "test-results/**", "playwright-report/**", "**/*.config.{js,ts,mjs,cjs}"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // Proíbe "// eslint-disable" e "/* eslint ... */": o agente não pode silenciar uma regra.
    linterOptions: {
      noInlineConfig: true,
    },
    rules: {
      // 🧠 Simplicidade: o código precisa caber na sua cabeça. Ajuste os números ao seu gosto.
      complexity: ["error", { max: 6 }],
      "max-depth": ["error", { max: 3 }],
      "max-lines-per-function": ["error", { max: 30, skipBlankLines: true, skipComments: true }],
      "max-params": ["error", { max: 3 }],

      // 🧱 Estrutura: if sempre com chaves (também proíbe "if (x) return;" numa linha só).
      curly: ["error", "all"],

      // 🏷️ Nomes: sem abreviações de 1 ou 2 letras (q, e, fn) e sem nomes gigantes. Exceções: i e id.
      "id-length": ["error", { min: 3, max: 30, exceptions: ["i", "id"] }],
      // 🏷️ Nomes genéricos não dizem nada. Renomeie (ex.: { data: agents }).
      "id-denylist": ["error", "data", "info", "temp", "tmp", "obj", "result", "resultado"],
      // 🏷️ camelCase, função com verbo + objeto, sem "And"/"Or". Ver bloco de constantes acima.
      "@typescript-eslint/naming-convention": ["error", ...namingTs],

      // 📤 Métodos e funções exportadas precisam declarar o tipo de retorno.
      "@typescript-eslint/explicit-module-boundary-types": "error",

      // 🚫 Sintaxe proibida (return com objeto/array, ternário, while, forEach, default export...).
      "no-restricted-syntax": asRule(baseRules),
    },
  },
  {
    // Componentes React: limite maior (JSX é longo) e ternário liberado.
    files: ["**/*.tsx"],
    rules: {
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
      "no-restricted-syntax": asRule(tsxRules),
      "@typescript-eslint/naming-convention": ["error", ...namingTsx],
    },
  },
  {
    // Hooks personalizados retornam objeto ou array por convenção do React.
    files: ["**/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": asRule(hookRules),
    },
  },
  {
    // Middleware de erro do Express tem 4 parâmetros obrigatórios (error, request, response, next).
    files: ["**/middleware/**/*.ts"],
    rules: {
      "max-params": ["error", { max: 4 }],
    },
  },
  // Camadas (ARCHITECTURE.md): rota → controller → service → repository → banco.
  // Cada camada só importa a de baixo. Um bloco por pasta, sem sobreposição.
  ...layerRules(),
  {
    // Testes descrevem cenários e podem ser longos.
    files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "e2e/**"],
    rules: {
      "max-lines-per-function": "off",
      "no-restricted-syntax": "off",
    },
  },
]);
