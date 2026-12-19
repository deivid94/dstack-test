#!/usr/bin/env sh
# Regra: PR pequeno. Falha se o PR alterar linhas demais.
# Uso: sh scripts/check-pr-size.sh [branch-base] [limite]
# Exemplo: sh scripts/check-pr-size.sh origin/main 400
# Não conta arquivos de lock (package-lock.json, pnpm-lock.yaml, yarn.lock).
BASE="${1:-origin/main}"
LIMIT="${2:-400}"

CHANGED=$(git diff --numstat "$BASE"...HEAD -- . \
  ':(exclude)package-lock.json' ':(exclude)pnpm-lock.yaml' ':(exclude)yarn.lock' |
  awk '$1 != "-" { total += $1 + $2 } END { print total + 0 }')

echo "Linhas alteradas em relação a $BASE: $CHANGED (limite: $LIMIT)"

if [ "$CHANGED" -gt "$LIMIT" ]; then
  echo "PR grande demais. Divida em PRs menores (um por tarefa do plano)."
  exit 1
fi
