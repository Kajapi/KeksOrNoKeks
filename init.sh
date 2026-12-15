#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
set -C
db=$(openssl rand -hex 32)
key=$(openssl rand -hex 32)
{
  cat .env.example
  printf 'POSTGRES_PASSWORD=%s\nN8N_ENCRYPTION_KEY=%s\n' "$db" "$key"
} > .env
