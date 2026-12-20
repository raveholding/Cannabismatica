#!/bin/bash
# Prueba local de supabase/10-venta-rubros.sql (NO toca la nube). Necesita PostgreSQL 16 instalado.
# Arma un banco con las funciones copiadas de la nube real (supabase/tests/banco-local, leídas en sólo lectura el 2026-12-19),
# corre la prueba antes y después de aplicar la actualización (dos veces, para ver que es idempotente).
# Uso: bash t/sql_venta_rubros_1219.sh
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; D=$(mktemp -d); chown postgres "$D" 2>/dev/null || true
B=/usr/lib/postgresql/16/bin; S="su postgres -c"
$S "$B/initdb -D $D/data -A trust -U postgres >/dev/null && $B/pg_ctl -D $D/data -o '-p 55433 -k $D' -l $D/log start >/dev/null"
trap "$S '$B/pg_ctl -D $D/data stop -m fast >/dev/null'" EXIT
sleep 2; P="psql -h $D -p 55433 -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "create database vr"
for f in "$R"/supabase/tests/banco-local/*.sql; do $P -d vr -f "$f"; done
echo "== antes de 10-venta-rubros.sql =="; $P -d vr -f "$R/supabase/tests/10-pruebas-venta-rubros.sql"
$P -d vr -f "$R/supabase/10-venta-rubros.sql"; $P -d vr -f "$R/supabase/10-venta-rubros.sql"
echo "== después =="; $P -d vr -f "$R/supabase/tests/10-pruebas-venta-rubros.sql" | tee "$D/out"
! grep -q FALLA "$D/out"
