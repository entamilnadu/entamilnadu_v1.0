#!/usr/bin/env bash
set -euo pipefail
: "${PGHOST:?PGHOST is required}" "${PGUSER:?PGUSER is required}" "${PGDATABASE:?PGDATABASE is required}"
recipient='10000000-0000-4000-8000-000000000003'
psql -v ON_ERROR_STOP=1 -f scripts/my-connect-postgres-bootstrap.sql
psql -v ON_ERROR_STOP=1 -f supabase/my-connect-identity.sql
psql -v ON_ERROR_STOP=1 -f supabase/my-connect-identity.sql
psql -v ON_ERROR_STOP=1 -f supabase/my-connect-signals.sql
psql -v ON_ERROR_STOP=1 -f supabase/my-connect-signals.sql
psql -v ON_ERROR_STOP=1 -f scripts/test-my-connect-postgres.sql
psql -v ON_ERROR_STOP=1 -c "INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000002','$recipient',10,'AAAAAAAAAAAAAAAAAAAAAA==','{}'::jsonb,clock_timestamp()+interval '2 minutes')"
# Hold the recipient advisory lock after the first insert so the second session is
# guaranteed to reach the trigger while that transaction still owns the lock.
psql -v ON_ERROR_STOP=1 -q -c "BEGIN; SELECT pg_advisory_xact_lock(hashtextextended('$recipient'::text,0)); INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000002','$recipient',1,'BBBBBBBBBBBBBBBBBBBBBB==','{}'::jsonb,clock_timestamp()+interval '2 minutes'); SELECT pg_sleep(2); COMMIT" >/tmp/my-connect-a.log 2>&1 &
pid_a=$!
sleep 0.2
set +e
psql -v ON_ERROR_STOP=1 -q -c "INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000001','$recipient',50,'CCCCCCCCCCCCCCCCCCCCCC==','{}'::jsonb,clock_timestamp()+interval '2 minutes')" >/tmp/my-connect-b.log 2>&1
status_b=$?
wait "$pid_a"; status_a=$?
set -e
if [[ "$status_a" -ne 0 ]]; then cat /tmp/my-connect-a.log; echo 'First locked insert unexpectedly failed' >&2; exit 1; fi
if [[ "$status_b" -eq 0 ]] || ! grep -q 'recipient inbox capacity reached' /tmp/my-connect-b.log; then cat /tmp/my-connect-b.log; echo 'Second concurrent insert did not fail specifically at inbox capacity' >&2; exit 1; fi
psql -v ON_ERROR_STOP=1 -c "DO \$\$ DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM public.connect_peer_signals WHERE to_user_id='$recipient' AND acknowledged_at IS NULL AND expires_at>clock_timestamp(); IF n<>50 THEN RAISE EXCEPTION 'capacity invariant failed: %',n; END IF; END \$\$;"
psql -v ON_ERROR_STOP=1 -c "UPDATE public.connect_peer_signals SET expires_at=clock_timestamp()-interval '1 second'"
psql -v ON_ERROR_STOP=1 -c "INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at) VALUES ('10000000-0000-4000-8000-000000000002','$recipient',2,'DDDDDDDDDDDDDDDDDDDDDD==','{}'::jsonb,clock_timestamp()+interval '2 minutes')"
echo 'My Connect PostgreSQL capacity and deterministic concurrent-admission tests passed'
