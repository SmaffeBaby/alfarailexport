#!/usr/bin/env bash
set -euo pipefail

repository=SmaffeBaby/alfarailexport
project=/home/devadmin/dev-projects/alfrailexport
state=/var/lib/alfrailexport-ci
runtime=/etc/dev-check-public/sites/alfrailexport/runtime
supabase="$project/supabase/production"
site=https://alfrailexport.app.devcheck.ru

exec 9>/run/lock/alfrailexport-release.lock
flock -n 9 || exit 0
install -d -m 750 "$state"
install -d -m 700 "$state/backups"
install -d -m 755 "$project/.releases"
git_dir="$state/source.git"
if [[ ! -d "$git_dir" ]]; then
    git init --bare "$git_dir"
fi

git --git-dir="$git_dir" fetch --no-tags "https://github.com/$repository.git"     '+refs/heads/main:refs/heads/main'
sha=$(git --git-dir="$git_dir" rev-parse refs/heads/main)
old_sha=
if [[ -f "$runtime/release.json" ]]; then
    old_sha=$(jq -er 'if .sha == null then "" else .sha | select(test("^[a-f0-9]{40}$")) end' "$runtime/release.json")
fi
[[ "$sha" != "$old_sha" ]] || exit 0

api="https://api.github.com/repos/$repository/actions"
github() {
    curl -fsS --connect-timeout 5 --max-time 20 -H 'Accept: application/vnd.github+json' "$api/$1"
}
runs=$(github "workflows/production.yml/runs?branch=main&head_sha=$sha&per_page=10")
attempt_file="$state/last-attempt"
last_attempt=
if [[ -f "$attempt_file" ]]; then
    last_attempt=$(<"$attempt_file")
fi
readarray -t runs_to_check < <(jq -r --arg sha "$sha" --arg repo "$repository" '
    .workflow_runs[]
    | select(.head_sha == $sha and .head_branch == "main" and .head_repository.full_name == $repo
        and (.event == "push" or .event == "workflow_dispatch")
        and (.status != "completed" or .conclusion == "success"))
    | [.id, .run_attempt] | @tsv' <<< "$runs")
validated_run=
for candidate in "${runs_to_check[@]}"; do
    read -r id attempt <<< "$candidate"
    [[ "$id" =~ ^[0-9]+$ && "$attempt" =~ ^[0-9]+$ ]] || exit 1
    if [[ "$last_attempt" == "$sha $id $attempt" ]]; then
        exit 0
    fi
    jobs=$(github "runs/$id/attempts/$attempt/jobs")
    if jq -e 'any(.jobs[]; .name == "Validate release" and .conclusion == "success")'         <<< "$jobs" >/dev/null; then
        validated_run="$sha $id $attempt"
        break
    fi
done
if [[ -z "$validated_run" ]]; then
    printf 'Waiting for GitHub Actions validation of %s\n' "$sha"
    exit 0
fi
read -r _ run_id run_attempt <<< "$validated_run"

verify_started=false
finish_release() {
    local status=$?
    trap - EXIT
    if [[ "$status" -eq 0 ]]; then
        return
    fi
    if [[ "$verify_started" == true ]]; then
        printf 'Application verification failed for %s; restoring the preceding containers.\n' "$sha" >&2
        if [[ -n "$old_sha" ]]; then
            compose "$project/.releases/$old_sha" up -d --wait --wait-timeout 100 --no-build || true
        else
            docker compose -f "$project/compose.yaml" -f "$project/compose.production.yaml" \
                up -d --wait --wait-timeout 100 --no-build || true
        fi
    fi

    local source="$runtime/release.json"
    local failure_json
    if [[ ! -f "$source" ]]; then
        source=/dev/null
    fi
    if failure_json=$(mktemp "$runtime/.release.XXXXXX") &&
        jq -s --arg sha "$sha" --arg run_id "$run_id" --arg run_attempt "$run_attempt" \
            '(first // {}) + {deployment_failure: {sha: $sha, run_id: $run_id, run_attempt: $run_attempt}}' \
            "$source" > "$failure_json" &&
        chmod 644 "$failure_json" && mv -T "$failure_json" "$runtime/release.json"; then
        printf 'Reported failed deployment of %s to GitHub Actions.\n' "$sha" >&2
    else
        printf 'Could not publish deployment failure for %s.\n' "$sha" >&2
    fi
    exit "$status"
}
trap finish_release EXIT
attempt_record=$(mktemp "$state/.attempt.XXXXXX")
printf '%s\n' "$validated_run" > "$attempt_record"
mv -T "$attempt_record" "$attempt_file"

if [[ -n "$old_sha" ]]; then
    migration_edits=$(git --git-dir="$git_dir" diff --name-only --diff-filter=DMRT "$old_sha" "$sha" \
        -- ':(glob)supabase/migrations/*.sql')
    if [[ -n "$migration_edits" ]]; then
        printf 'Existing SQL migrations changed. Add a new migration instead:\n%s\n' "$migration_edits" >&2
        exit 1
    fi
fi

release="$project/.releases/$sha"
if [[ ! -d "$release" ]]; then
    staging=$(mktemp -d "$project/.releases/.incoming.XXXXXX")
    git --git-dir="$git_dir" archive "$sha" | tar -xf - -C "$staging"
    chmod 755 "$staging"
    mv -T "$staging" "$release"
fi

changed() {
    [[ -z "$old_sha" ]] && return 0
    local status=0
    git --git-dir="$git_dir" diff --quiet "$old_sha" "$sha" -- "$@" || status=$?
    [[ "$status" -le 1 ]] || exit "$status"
    [[ "$status" == 1 ]]
}

baseline_web=alfrailexport-web
baseline_backend=alfrailexport-backend
web_image=$baseline_web
backend_image=$baseline_backend
if [[ -n "$old_sha" ]]; then
    web_image=$(jq -er '.web_image' "$runtime/release.json")
    backend_image=$(jq -er '.backend_image' "$runtime/release.json")
fi

services=()
publishable_key=$(sed -n 's/^SUPABASE_PUBLISHABLE_KEY=\(sb_publishable_[A-Za-z0-9_-]\{1,\}\)$/\1/p' "$supabase/.env")
if [[ ! "$publishable_key" =~ ^sb_publishable_[A-Za-z0-9_-]+$ ]]; then
    printf 'Missing or invalid SUPABASE_PUBLISHABLE_KEY in the production Supabase config.\n' >&2
    exit 1
fi
if changed Dockerfile .dockerignore docker/nginx.conf docker/nginx.production.conf package.json \
    package-lock.json tsconfig.json vite.config.ts index.html src public compose.production.yaml; then
    web_image="alfrailexport-web:$sha"
    VITE_SUPABASE_PUBLISHABLE_KEY="$publishable_key" docker build --target frontend \
        --build-arg VITE_SUPABASE_PUBLISHABLE_KEY -t "$web_image" "$release"
    services+=(web)
fi
if changed Dockerfile .dockerignore backend compose.production.yaml; then
    backend_image="alfrailexport-backend:$sha"
    docker build --target backend -t "$backend_image" "$release"
    services+=(backend)
fi

compose() {
    local directory=$1
    shift
    docker compose --env-file "$directory/release.env" -f "$directory/compose.production.yaml" "$@"
}
db() {
    docker compose -p alfrailexport-studio -f "$supabase/docker-compose.yml" \
        -f "$supabase/compose.publication.yaml" --env-file "$supabase/.env" "$@"
}
printf 'WEB_IMAGE=%s\nBACKEND_IMAGE=%s\n' "$web_image" "$backend_image" > "$release/release.env"
chmod 644 "$release/release.env"
compose "$release" config -q

migration_files=("$release"/supabase/migrations/*.sql)
if [[ -f "${migration_files[0]}" ]] && changed supabase/migrations; then
    (cd "$release" && bash deploy/validate-migrations.sh)
    backup=$(mktemp "$state/backups/$sha.XXXXXX.pgdump")
    db exec -T db pg_dump -U postgres -d postgres --format=custom > "$backup"
    db exec -T db pg_restore --list < "$backup" >/dev/null
    printf 'Verified PostgreSQL backup: %s\n' "$backup"
    (
        export PGPASSWORD
        PGPASSWORD=$(sed -n 's/^POSTGRES_PASSWORD=\([0-9a-fA-F]\{32\}\)$/\1/p' "$supabase/.env")
        [[ "$PGPASSWORD" =~ ^[0-9a-fA-F]{32}$ ]]
        docker run --rm --network alfrailexport-studio_default --env PGPASSWORD \
            --mount "type=bind,src=$release/supabase,dst=/migration-source,readonly" \
            --mount type=volume,src=alfrailexport-ci-npm,dst=/root/.npm \
            --workdir /project node:24-bookworm-slim \
            sh -ec '
                cp -R /migration-source ./supabase
                npm exec --yes --package=supabase@3.4.0 -- supabase db push \
                    --db-url "postgresql://postgres@db:5432/postgres?sslmode=disable" --yes
            '
    )
fi

verify_started=true
if changed compose.production.yaml; then
    compose "$release" up -d --wait --wait-timeout 100 --no-build
elif (( ${#services[@]} )); then
    compose "$release" up -d --wait --wait-timeout 100 --no-build --no-deps "${services[@]}"
fi

curl -fsS --connect-timeout 5 --max-time 10 "$site/" | grep -q '<title>Alfrail Export</title>'
[[ $(curl -fsS --max-time 10 -o /dev/null -w '%{http_code}' "$site/api/health") == 204 ]]
curl -fsS --max-time 10 -H "apikey: $publishable_key" "$site/supabase/auth/v1/settings" |
    jq -e 'type == "object" and has("external")' >/dev/null
curl -fsS --max-time 10 -H "apikey: $publishable_key" "$site/supabase/rest/v1/site_header?select=id&limit=1" |
    jq -e 'type == "array"' >/dev/null
release_json=$(mktemp "$runtime/.release.XXXXXX")
jq -n --arg sha "$sha" --arg web "$web_image" --arg backend "$backend_image" \
    '{sha:$sha, web_image:$web, backend_image:$backend}' > "$release_json"
chmod 644 "$release_json"
mv -T "$release_json" "$runtime/release.json"
trap - EXIT
printf 'Production release verified: %s\n' "$sha"
