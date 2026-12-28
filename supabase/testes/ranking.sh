#!/bin/bash
# Testa ranking.sql num Postgres de verdade, criado numa pasta temporária e apagado no fim. Fica fora dos testes do GitHub.
# precisa do PostgreSQL 14 ou mais novo (Ubuntu: apt install postgresql). uso: bash ranking.sh
set -e; cd "$(dirname "$0")"; B=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1); D=$(mktemp -d); U=""; [ "$(id -u)" = 0 ] && { chown postgres "$D"; U="setpriv --reuid=postgres --regid=postgres --clear-groups"; }
fim() { $U "$B/pg_ctl" -D "$D/d" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"; }; trap fim EXIT
$U "$B/initdb" -D "$D/d" -U postgres -E UTF8 --locale=C.UTF-8 >/dev/null; $U "$B/pg_ctl" -D "$D/d" -o "-k $D -c listen_addresses=''" -l "$D/log" -w start >/dev/null
P="psql -h $D -U postgres -v ON_ERROR_STOP=1 -qAt"; $P -c "create role anon; create role authenticated;" -c "alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated; grant usage on schema public to anon, authenticated;" # como no Supabase
$P -f ../ranking.sql; $P -f ../ranking.sql; echo "ok    Roda duas vezes seguidas sem erro"; $P -f ranking.test.sql | tee "$D/r"; ! grep -q FALHA "$D/r"
$P -c "delete from ranking_jogadores"; node ranking-jogo.js "$D" # precisa de npm install em projeto/testes
