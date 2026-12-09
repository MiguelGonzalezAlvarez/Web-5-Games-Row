#!/usr/bin/env bash
# Deterministic verification harness for the Web-5-Games-Row AI Software Factory.
# Usage:
#   ./scripts/factory-check.sh [--backend-only | --frontend-only] [--strict] [--strict-lint]
#
# Exit codes:
#   0  All executed checks passed (warnings/skips allowed unless --strict / --strict-lint)
#   1  One or more checks failed

set -uo pipefail

RUN_BACKEND=1
RUN_FRONTEND=1
STRICT_SKIPS=0
STRICT_LINT=0

for arg in "$@"; do
  case "$arg" in
    --backend-only)  RUN_FRONTEND=0 ;;
    --frontend-only) RUN_BACKEND=0 ;;
    --strict)        STRICT_SKIPS=1 ;;
    --strict-lint)   STRICT_LINT=1 ;;
    -h|--help)
      sed -n '2,8p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 2
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null)"; then
  :
else
  REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
fi

BRANCH="$(git -C "$REPO_ROOT" rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'unknown')"
COMMIT="$(git -C "$REPO_ROOT" rev-parse --short HEAD 2>/dev/null || echo 'unknown')"
TIMESTAMP="$(date -u '+%Y-%m-%dT%H:%M:%SZ')"

PASS_COUNT=0
FAIL_COUNT=0
WARN_COUNT=0
SKIP_COUNT=0

declare -a RESULTS=()

record_result() {
  local check="$1"
  local status="$2"
  local detail="$3"
  RESULTS+=("| \`${check}\` | **${status}** | ${detail} |")
  case "$status" in
    PASS) PASS_COUNT=$((PASS_COUNT + 1)) ;;
    FAIL) FAIL_COUNT=$((FAIL_COUNT + 1)) ;;
    WARN) WARN_COUNT=$((WARN_COUNT + 1)) ;;
    SKIP) SKIP_COUNT=$((SKIP_COUNT + 1)) ;;
  esac
}

echo "=== Factory Verification Harness ==="
echo "Repo:      $REPO_ROOT"
echo "Branch:    $BRANCH ($COMMIT)"
echo "Timestamp: $TIMESTAMP"
echo ""

# ---------------------------------------------------------------------------
# Backend Checks
# ---------------------------------------------------------------------------
if [[ "$RUN_BACKEND" -eq 1 ]]; then
  echo "--- [Backend] ---"
  BACKEND_DIR="$REPO_ROOT/backend"

  PYTHON_BIN=""
  if [[ -x "$BACKEND_DIR/.venv/bin/python" ]]; then
    PYTHON_BIN="$BACKEND_DIR/.venv/bin/python"
  elif [[ -x "$BACKEND_DIR/venv/bin/python" ]]; then
    PYTHON_BIN="$BACKEND_DIR/venv/bin/python"
  elif command -v python3 >/dev/null 2>&1; then
    PYTHON_BIN="$(command -v python3)"
  fi

  RUFF_BIN=""
  if [[ -x "$BACKEND_DIR/.venv/bin/ruff" ]]; then
    RUFF_BIN="$BACKEND_DIR/.venv/bin/ruff"
  elif [[ -x "$BACKEND_DIR/venv/bin/ruff" ]]; then
    RUFF_BIN="$BACKEND_DIR/venv/bin/ruff"
  elif command -v ruff >/dev/null 2>&1; then
    RUFF_BIN="$(command -v ruff)"
  fi

  if [[ -z "$PYTHON_BIN" ]]; then
    record_result "backend:syntax" "SKIP" "python3 not found on PATH"
    record_result "backend:pytest" "SKIP" "python3 not found on PATH"
  else
    # 1. Pure AST syntax check (side-effect-free, no __pycache__ writes)
    SYNTAX_OUT="$("$PYTHON_BIN" -B - "$BACKEND_DIR" <<'PYEOF' 2>&1
import ast, pathlib, sys
root = pathlib.Path(sys.argv[1])
targets = [root / "main.py"]
for sub in ("app", "tests"):
    d = root / sub
    if d.is_dir():
        targets.extend(sorted(d.rglob("*.py")))
errors = []
checked = 0
for path in targets:
    if not path.is_file():
        continue
    checked += 1
    try:
        ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    except SyntaxError as exc:
        errors.append(f"{path.relative_to(root)}:{exc.lineno}: {exc.msg}")
if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"{checked} Python files parsed cleanly")
PYEOF
)"
    if [[ $? -eq 0 ]]; then
      echo "[PASS] backend:syntax — $SYNTAX_OUT"
      record_result "backend:syntax" "PASS" "$SYNTAX_OUT"
    else
      echo "[FAIL] backend:syntax"
      echo "$SYNTAX_OUT"
      record_result "backend:syntax" "FAIL" "Syntax errors found (see log above)"
    fi

    # 2. Ruff checks (critical errors = hard gate; style debt = advisory unless --strict-lint)
    if [[ -n "$RUFF_BIN" ]]; then
      CRIT_OUT="$(cd "$BACKEND_DIR" && "$RUFF_BIN" check --select E9,F63,F7,F82 app main.py 2>&1)"
      if [[ $? -eq 0 ]]; then
        echo "[PASS] backend:ruff-critical — 0 critical lint errors"
        record_result "backend:ruff-critical" "PASS" "0 critical errors (E9,F63,F7,F82)"
      else
        echo "[FAIL] backend:ruff-critical"
        echo "$CRIT_OUT"
        record_result "backend:ruff-critical" "FAIL" "Critical ruff errors found"
      fi

      STYLE_OUT="$(cd "$BACKEND_DIR" && "$RUFF_BIN" check app --ignore E501 --statistics 2>&1)"
      STYLE_EXIT=$?
      if [[ "$STYLE_EXIT" -eq 0 ]]; then
        echo "[PASS] backend:ruff-style — 0 style issues"
        record_result "backend:ruff-style" "PASS" "0 style issues"
      else
        ISSUE_SUMMARY="$(echo "$STYLE_OUT" | grep -E '^Found [0-9]+ error' | tail -n 1 | tr -d '\r')"
        [[ -z "$ISSUE_SUMMARY" ]] && ISSUE_SUMMARY="$(echo "$STYLE_OUT" | tail -n 1 | tr -d '\r')"
        if [[ "$STRICT_LINT" -eq 1 ]]; then
          echo "[FAIL] backend:ruff-style — $ISSUE_SUMMARY"
          record_result "backend:ruff-style" "FAIL" "$ISSUE_SUMMARY"
        else
          echo "[WARN] backend:ruff-style — $ISSUE_SUMMARY"
          record_result "backend:ruff-style" "WARN" "$ISSUE_SUMMARY (advisory; use --strict-lint to enforce)"
        fi
      fi
    else
      echo "[SKIP] backend:ruff — ruff not installed"
      record_result "backend:ruff-critical" "SKIP" "ruff not installed"
    fi

    # 3. Pytest (auto-detect backend/.venv/bin/pytest or backend/venv/bin/pytest, fallback to active Python)
    PYTEST_CMD=()
    if [[ -x "$BACKEND_DIR/.venv/bin/pytest" ]]; then
      PYTEST_CMD=("$BACKEND_DIR/.venv/bin/pytest")
    elif [[ -x "$BACKEND_DIR/venv/bin/pytest" ]]; then
      PYTEST_CMD=("$BACKEND_DIR/venv/bin/pytest")
    elif "$PYTHON_BIN" -B -c "import fastapi, pytest" >/dev/null 2>&1; then
      PYTEST_CMD=("$PYTHON_BIN" -B -m pytest)
    fi

    if [[ "${#PYTEST_CMD[@]}" -gt 0 ]]; then
      PYTEST_OUT="$(cd "$BACKEND_DIR" && "${PYTEST_CMD[@]}" tests/ -v --tb=short 2>&1)"
      PYTEST_EXIT=$?
      PYTEST_SUMMARY="$(echo "$PYTEST_OUT" | grep -E '=+ .* in [0-9.]+s =+' | tail -n 1 | sed 's/^=* //; s/ =*$//')"
      [[ -z "$PYTEST_SUMMARY" ]] && PYTEST_SUMMARY="exit code $PYTEST_EXIT"
      if [[ "$PYTEST_EXIT" -eq 0 ]]; then
        echo "[PASS] backend:pytest — $PYTEST_SUMMARY"
        record_result "backend:pytest" "PASS" "$PYTEST_SUMMARY"
      else
        echo "[FAIL] backend:pytest — $PYTEST_SUMMARY"
        echo "$PYTEST_OUT" | tail -n 40
        record_result "backend:pytest" "FAIL" "$PYTEST_SUMMARY"
      fi
    else
      echo "[SKIP] backend:pytest — backend Python dependencies not installed in $PYTHON_BIN"
      record_result "backend:pytest" "SKIP" "deps not installed (\`python3 -m venv backend/.venv && backend/.venv/bin/pip install -r backend/requirements.txt\`)"
    fi
  fi
  echo ""
fi

# ---------------------------------------------------------------------------
# Frontend Checks
# ---------------------------------------------------------------------------
if [[ "$RUN_FRONTEND" -eq 1 ]]; then
  echo "--- [Frontend] ---"
  FRONTEND_DIR="$REPO_ROOT/frontend"

  if command -v node >/dev/null 2>&1; then
    PKG_OUT="$(node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8')); console.log('package.json valid')" "$FRONTEND_DIR/package.json" 2>&1)"
    if [[ $? -eq 0 ]]; then
      echo "[PASS] frontend:package-json — $PKG_OUT"
      record_result "frontend:package-json" "PASS" "$PKG_OUT"
    else
      echo "[FAIL] frontend:package-json — $PKG_OUT"
      record_result "frontend:package-json" "FAIL" "Invalid package.json"
    fi
  else
    record_result "frontend:package-json" "SKIP" "node not found on PATH"
  fi

  if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
    echo "[SKIP] frontend checks — frontend/node_modules missing (run: cd frontend && npm ci)"
    record_result "frontend:typecheck" "SKIP" "node_modules missing (\`cd frontend && npm ci\`)"
    record_result "frontend:test" "SKIP" "node_modules missing (\`cd frontend && npm ci\`)"
    record_result "frontend:build" "SKIP" "node_modules missing (\`cd frontend && npm ci\`)"
    record_result "frontend:lint" "SKIP" "node_modules missing (\`cd frontend && npm ci\`)"
  else
    # 1. TypeScript typecheck
    TSC_OUT="$(cd "$FRONTEND_DIR" && npx --no-install tsc --noEmit 2>&1)"
    if [[ $? -eq 0 ]]; then
      echo "[PASS] frontend:typecheck — 0 TypeScript errors"
      record_result "frontend:typecheck" "PASS" "0 TypeScript errors"
    else
      echo "[FAIL] frontend:typecheck"
      echo "$TSC_OUT" | tail -n 30
      record_result "frontend:typecheck" "FAIL" "TypeScript errors found"
    fi

    # 2. Vitest (single-run via npm test -- --run, non-interactive)
    VITEST_OUT="$(cd "$FRONTEND_DIR" && CI=true NO_COLOR=1 npm test -- --run 2>&1)"
    VITEST_EXIT=$?
    VITEST_SUMMARY="$(echo "$VITEST_OUT" | grep -E 'Tests[[:space:]]+' | tail -n 1 | xargs || true)"
    [[ -z "$VITEST_SUMMARY" ]] && VITEST_SUMMARY="exit code $VITEST_EXIT"
    if [[ "$VITEST_EXIT" -eq 0 ]]; then
      echo "[PASS] frontend:test — $VITEST_SUMMARY"
      record_result "frontend:test" "PASS" "$VITEST_SUMMARY"
    else
      echo "[FAIL] frontend:test — $VITEST_SUMMARY"
      echo "$VITEST_OUT" | tail -n 40
      record_result "frontend:test" "FAIL" "$VITEST_SUMMARY"
    fi

    # 3. Astro production build
    BUILD_OUT="$(cd "$FRONTEND_DIR" && npm run build 2>&1)"
    if [[ $? -eq 0 ]]; then
      echo "[PASS] frontend:build — Astro build succeeded"
      record_result "frontend:build" "PASS" "Astro build succeeded"
    else
      echo "[FAIL] frontend:build"
      echo "$BUILD_OUT" | tail -n 30
      record_result "frontend:build" "FAIL" "Astro build failed"
    fi

    # 4. ESLint (advisory by default to match CI `|| true`, hard gate with --strict-lint)
    LINT_OUT="$(cd "$FRONTEND_DIR" && npm run lint 2>&1)"
    if [[ $? -eq 0 ]]; then
      echo "[PASS] frontend:lint — 0 ESLint errors"
      record_result "frontend:lint" "PASS" "0 ESLint errors"
    else
      if [[ "$STRICT_LINT" -eq 1 ]]; then
        echo "[FAIL] frontend:lint"
        echo "$LINT_OUT" | tail -n 25
        record_result "frontend:lint" "FAIL" "ESLint errors found"
      else
        echo "[WARN] frontend:lint — ESLint reported issues (advisory)"
        record_result "frontend:lint" "WARN" "ESLint issues present (advisory; use --strict-lint to enforce)"
      fi
    fi
  fi
  echo ""
fi

# ---------------------------------------------------------------------------
# Summary Report (copy/paste into PRs and .factory/runs/ logs)
# ---------------------------------------------------------------------------
VERDICT="PASS"
EXIT_CODE=0

if [[ "$FAIL_COUNT" -gt 0 ]]; then
  VERDICT="FAIL"
  EXIT_CODE=1
elif [[ "$STRICT_SKIPS" -eq 1 && "$SKIP_COUNT" -gt 0 ]]; then
  VERDICT="FAIL (strict mode: ${SKIP_COUNT} skipped)"
  EXIT_CODE=1
elif [[ "$WARN_COUNT" -gt 0 || "$SKIP_COUNT" -gt 0 ]]; then
  VERDICT="PASS (with ${WARN_COUNT} warnings, ${SKIP_COUNT} skips)"
fi

echo "### Factory Check Summary"
echo "- **Branch**: \`${BRANCH}\` (\`${COMMIT}\`)"
echo "- **Timestamp**: \`${TIMESTAMP}\`"
echo "- **Verdict**: **${VERDICT}** (${PASS_COUNT} passed, ${FAIL_COUNT} failed, ${WARN_COUNT} warnings, ${SKIP_COUNT} skipped)"
echo ""
echo "| Check | Status | Details |"
echo "|-------|--------|---------|"
for row in "${RESULTS[@]}"; do
  echo "$row"
done

exit "$EXIT_CODE"
