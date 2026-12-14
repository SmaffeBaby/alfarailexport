#!/usr/bin/env bash
set -euo pipefail

shopt -s nullglob
previous=
for file in supabase/migrations/*.sql; do
    name=${file##*/}
    if [[ ! $name =~ ^([0-9]{14})_[A-Za-z0-9_][A-Za-z0-9_-]*\.sql$ ]]; then
        printf 'Invalid migration filename: %s\n' "$name" >&2
        exit 1
    fi
    if [[ ${BASH_REMATCH[1]} == "$previous" ]]; then
        printf 'Duplicate migration timestamp: %s\n' "$name" >&2
        exit 1
    fi
    previous=${BASH_REMATCH[1]}
done
