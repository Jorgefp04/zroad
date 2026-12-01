#!/usr/bin/env bash
# Genera PROJECT_EXPORT.md: prompt de traspaso + docs + código en un solo archivo,
# para pegarlo o subirlo a otro LLM. Ejecutar desde la raíz del proyecto:
#   bash tools/export_context.sh
set -e
OUT="PROJECT_EXPORT.md"
FILES=(CONTEXT.md README.md docs/GDD.md docs/ARCHITECTURE.md docs/TASKS.md docs/KNOWN_ISSUES.md docs/HISTORY.md docs/KANVAS_SETUP.md docs/TEST_PLAN.md docs/REVIEW.md docs/kanvas-plan.json index.html src/game.js tests/game.test.cjs tools/setup_kanvas.py tools/sync_kanvas_plan.py tools/run_tests.py tools/publish_reviews.py)
if [[ -f kanvas.json ]]; then FILES+=(kanvas.json); fi
if [[ -f .agents/skills/kanvas/SKILL.md ]]; then FILES+=(.agents/skills/kanvas/SKILL.md); fi

echo "# PROJECT_EXPORT (generado automáticamente)" > "$OUT"
echo "" >> "$OUT"
echo "Contiene todos los archivos del proyecto. Empieza por CONTEXT.md: son las instrucciones para ti." >> "$OUT"

for f in "${FILES[@]}"; do
  ext="${f##*.}"
  echo "" >> "$OUT"
  echo "---" >> "$OUT"
  echo "" >> "$OUT"
  echo "## FILE: $f" >> "$OUT"
  echo "" >> "$OUT"
  case "$ext" in
    md) lang="markdown" ;;
    js|cjs) lang="javascript" ;;
    py) lang="python" ;;
    json) lang="json" ;;
    html) lang="html" ;;
    *) lang="" ;;
  esac
  # fence de 4 backticks para poder incluir bloques de 3 dentro de los .md
  echo "\`\`\`\`$lang" >> "$OUT"
  cat "$f" >> "$OUT"
  echo "" >> "$OUT"
  echo "\`\`\`\`" >> "$OUT"
done
echo "Generado $OUT ($(wc -c < "$OUT") bytes)"
