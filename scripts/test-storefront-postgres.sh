#!/usr/bin/env bash
set -euo pipefail
: "${PGHOST:?PGHOST is required}" "${PGUSER:?PGUSER is required}" "${PGDATABASE:?PGDATABASE is required}"
psql -v ON_ERROR_STOP=1 -f scripts/storefront-postgres-bootstrap.sql
psql -v ON_ERROR_STOP=1 -f supabase/storefront-orders.sql
# Reapplying catches non-idempotent policy/trigger/function setup regressions.
psql -v ON_ERROR_STOP=1 -f supabase/storefront-orders.sql
psql -v ON_ERROR_STOP=1 -f scripts/test-storefront-postgres.sql
