#!/usr/bin/env bash
set -euo pipefail

# =========================
# Config
# =========================
OUT_DIR="ai_context"
ROOT_DIR="."

# Generate Timestamp (Format: YYYY-MM-DD_HH-MM-SS)
TIMESTAMP=$(date +'%Y-%m-%d_%H-%M-%S')

echo "🧹 Resetting output dir: ${OUT_DIR}"
# Hapus folder lama biar gak numpuk (sudah ada di script asli)
rm -rf "${OUT_DIR}"
mkdir -p "${OUT_DIR}"

# Optional: extra prune dirs (colon-separated), contoh:
# EXTRA_PRUNE_DIRS="tmp:.cache:.pnpm-store"
EXTRA_PRUNE_DIRS="${EXTRA_PRUNE_DIRS:-}"

# Directories to prune (skip entirely)
PRUNE_DIRS=(
  "node_modules"
  ".git"
  ".next"
  ".vercel"
  ".turbo"
  "dist"
  "out"
  "build"
  "playwright-report"
  "test-results"
  "coverage"
  "tmp"
)

# Always define this so "nounset" won't explode
extra_prunes=()
if [[ -n "${EXTRA_PRUNE_DIRS}" ]]; then
  IFS=':' read -r -a extra_prunes <<< "${EXTRA_PRUNE_DIRS}"
  PRUNE_DIRS+=("${extra_prunes[@]}")
fi

# File excludes (by name/glob)
EXCLUDE_NAME_PATTERNS=(
  ".DS_Store"
  ".env"
  ".env.local"
  ".env.*.local"
  "*.lock"
  "*-lock.*"
  "*.tsbuildinfo"
  "*.png"
  "*.jpg"
  "*.jpeg"
  "*.ico"
  "*.svg"
  "*.webp"
  "*.gif"
  "*.mp4"
  "*.mov"
  "*.pdf"
)

# =========================
# Helpers
# =========================
append_file() {
  local f="$1"
  printf '\n<file path="%s">\n' "$f"
  cat "$f"
  printf '\n</file>\n'
}

# Build: (-type d ( -name a -o -name b ... ) -prune -o)
build_prune_args() {
  local -a args=()
  args+=( -type d "(" )
  for d in "${PRUNE_DIRS[@]}"; do
    args+=( -name "$d" -o )
  done
  # remove trailing -o safely
  unset 'args[${#args[@]}-1]'
  args+=( ")" -prune -o )
  echo "${args[@]}"
}

# Build file exclude args: ! -name pattern ...
build_exclude_args() {
  local -a args=()
  for pat in "${EXCLUDE_NAME_PATTERNS[@]}"; do
    args+=( "!" -name "$pat" )
  done
  echo "${args[@]}"
}

dump_paths() {
  local output_file="$1"
  shift
  local -a paths=( "$@" )

  echo "📦 Generating $(basename "$output_file") ..."
  : > "$output_file"
  echo "<context_dump>" >> "$output_file"

  local prune_str exclude_str
  prune_str="$(build_prune_args)"
  exclude_str="$(build_exclude_args)"

  # Convert the strings to arrays safely
  # shellcheck disable=SC2206
  local -a PRUNE_ARGS=( $prune_str )
  # shellcheck disable=SC2206
  local -a EXCLUDE_ARGS=( $exclude_str )

  for p in "${paths[@]}"; do
    if [[ -f "$p" ]]; then
      append_file "$p" >> "$output_file"
    elif [[ -d "$p" ]]; then
      while IFS= read -r -d '' f; do
        append_file "$f" >> "$output_file"
      done < <(
        find "$p" \
          "${PRUNE_ARGS[@]}" \
          -type f \
          "${EXCLUDE_ARGS[@]}" \
          -print0
      )
    fi
  done

  echo "</context_dump>" >> "$output_file"
}

dump_pages() {
  local output_file="$1"
  local base="src/app"

  echo "📦 Generating $(basename "$output_file") ..."
  : > "$output_file"
  echo "<context_dump>" >> "$output_file"

  local prune_str exclude_str
  prune_str="$(build_prune_args)"
  exclude_str="$(build_exclude_args)"

  # shellcheck disable=SC2206
  local -a PRUNE_ARGS=( $prune_str )
  # shellcheck disable=SC2206
  local -a EXCLUDE_ARGS=( $exclude_str )

  while IFS= read -r -d '' f; do
    append_file "$f" >> "$output_file"
  done < <(
    find "$base" \
      "${PRUNE_ARGS[@]}" \
      -type d \( -name "api" -o -name "actions" \) -prune -o \
      -type f \
      "${EXCLUDE_ARGS[@]}" \
      -print0
  )

  echo "</context_dump>" >> "$output_file"
}

# =========================
# 0) Tree
# =========================
echo "🌳 Generating context_tree.txt..."
TREE_IGNORE="node_modules|.git|.next|.vercel|.turbo|dist|out|build|playwright-report|test-results|coverage|tmp|*.lock|*.tsbuildinfo"
{
  echo "<project_structure>"
  if command -v tree >/dev/null 2>&1; then
    tree -a -I "$TREE_IGNORE" "$ROOT_DIR"
  else
    find "$ROOT_DIR" -maxdepth 4 -print
  fi
  echo "</project_structure>"
} > "${OUT_DIR}/${TIMESTAMP}_context_tree.txt"

# =========================
# 1) Core
# =========================
dump_paths "${OUT_DIR}/${TIMESTAMP}_context_core.txt" \
  "package.json" \
  "tsconfig.json" \
  "next.config.ts" \
  "playwright.config.ts" \
  "vercel.json" \
  "components.json" \
  "eslint.config.mjs" \
  "postcss.config.mjs" \
  "next-env.d.ts" \
  "docs" \
  "src/middleware.ts"

# =========================
# 2) DB
# =========================
dump_paths "${OUT_DIR}/${TIMESTAMP}_context_db.txt" \
  "prisma"

# =========================
# 3) Logic & Backend
# =========================
dump_paths "${OUT_DIR}/${TIMESTAMP}_context_logic.txt" \
  "src/lib" \
  "src/hooks" \
  "src/app/actions" \
  "src/app/api" \
  "scripts"

# =========================
# 4) Tests
# =========================
dump_paths "${OUT_DIR}/${TIMESTAMP}_context_tests.txt" \
  "e2e"

# =========================
# 5) UI Components
# =========================
dump_paths "${OUT_DIR}/${TIMESTAMP}_context_components.txt" \
  "src/components"

# =========================
# 6) Pages (src/app minus api/actions)
# =========================
dump_pages "${OUT_DIR}/${TIMESTAMP}_context_pages.txt"

echo ""
echo "✅ DONE. Files generated in '${OUT_DIR}':"
ls -lh "${OUT_DIR}"