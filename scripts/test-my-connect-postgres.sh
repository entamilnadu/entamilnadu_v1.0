#!/usr/bin/env bash
set -euo pipefail
: "${PGHOST:?PGHOST is required}" "${PGUSER:?PGUSER is required}" "${PGDATABASE:?PGDATABASE is required}"
psql -v ON_ERROR_STOP=1 -f scripts/my-connect-postgres-bootstrap.sql
psql -v ON_ERROR_STOP=1 -f supabase/my-connect-signals.sql
psql -v ON_ERROR_STOP=1 -f supabase/my-connect-signals.sql
psql -v ON_ERROR_STOP=1 -f scripts/test-my-connect-postgres.sql
psql -v ON_ERROR_STOP=1 -q -c "INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003',1,'BBBBBBBBBBBBBBBBBBBBBB==','{}'::jsonb,clock_timestamp()+interval '2 minutes')" >/tmp/my-connect-a.log 2>&1 &
pid_a=$!
psql -v ON_ERROR_STOP=1 -q -c "INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003',50,'CCCCCCCCCCCCCCCCCCCCCC==','{}'::jsonb,clock_timestamp()+interval '2 minutes')" >/tmp/my-connect-b.log 2>&1 &
pid_b=$!
set +e
wait "$pid_a"; status_a=$?
wait "$pid_b"; status_b=$?
set -e
successes=0; failures=0
for status in "$status_a" "$status_b"; do if [[ "$status" -eq 0 ]]; then successes=$((successes+1)); else failures=$((failures+1)); fi; done
if [[ "$successes" -ne 1 || "$failures" -ne 1 ]]; then cat /tmp/my-connect-a.log /tmp/my-connect-b.log; echo "Expected one concurrent insert success and one capacity rejection; got $successes/$failures" >&2; exit 1; fi
if [[ "$status_a" -ne 0 ]] && ! grep -q 'recipient inbox capacity reached' /tmp/my-connect-a.log; then cat /tmp/my-connect-a.log; echo 'First insert failed for an unexpected reason' >&2; exit 1; fi
if [[ "$status_b" -ne 0 ]] && ! grep -q 'recipient inbox capacity reached' /tmp/my-connect-b.log; then cat /tmp/my-connect-b.log; echo 'Second insert failed for an unexpected reason' >&2; exit 1; fi
psql -v ON_ERROR_STOP=1 -c "DO \$\$ DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM public.connect_peer_signals WHERE to_user_id='10000000-0000-4000-8000-000000000003' AND expires_at>clock_timestamp(); IF n<>50 THEN RAISE EXCEPTION 'capacity invariant failed: %',n; END IF; END \$\$;"
psql -v ON_ERROR_STOP=1 -c "UPDATE public.connect_peer_signals SET expires_at=clock_timestamp()-interval '1 second'"
psql -v ON_ERROR_STOP=1 -c "INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003',2,'DDDDDDDDDDDDDDDDDDDDDD==','{}'::jsonb,clock_timestamp()+interval '2 minutes')"
echo 'My Connect PostgreSQL capacity and concurrency tests passed'
