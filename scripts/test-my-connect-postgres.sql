TRUNCATE public.connect_peer_signals;
INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
SELECT '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003',g,repeat('A',21)||substr('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',g,1)||'==','{}'::jsonb,clock_timestamp()+interval '2 minutes' FROM generate_series(1,49) g;
DO $$ DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM public.connect_peer_signals WHERE to_user_id='10000000-0000-4000-8000-000000000003' AND acknowledged_at IS NULL AND expires_at>clock_timestamp(); IF n<>49 THEN RAISE EXCEPTION 'expected 49 pending rows, got %',n; END IF; END $$;

-- Acknowledgment removes a row from the inbox but retains its uniqueness tombstone until expiry.
UPDATE public.connect_peer_signals SET acknowledged_at=clock_timestamp() WHERE from_user_id='10000000-0000-4000-8000-000000000001' AND sequence=1;
DO $$ DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM public.connect_peer_signals WHERE to_user_id='10000000-0000-4000-8000-000000000003' AND acknowledged_at IS NULL AND expires_at>clock_timestamp(); IF n<>48 THEN RAISE EXCEPTION 'acknowledged signal still consumes inbox capacity'; END IF; END $$;
DO $$ BEGIN
 BEGIN
  INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
  VALUES ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003',1,'ZZZZZZZZZZZZZZZZZZZZZA==','{}'::jsonb,clock_timestamp()+interval '2 minutes');
  RAISE EXCEPTION 'acknowledged signal sequence was replayed successfully';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
END $$;
-- Sequence and nonce uniqueness are independent replay barriers.
DO $$ BEGIN
 BEGIN
  INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
  VALUES ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003',2,'AAAAAAAAAAAAAAAAAAAAAA==','{}'::jsonb,clock_timestamp()+interval '2 minutes');
  RAISE EXCEPTION 'acknowledged signal nonce was replayed successfully';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
END $$;

DO $$
DECLARE role_name text; privilege_name text;
BEGIN
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOREACH privilege_name IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE'] LOOP
   IF has_table_privilege(role_name,'public.connect_peer_signals',privilege_name) THEN
    RAISE EXCEPTION '% unexpectedly has % on connect_peer_signals',role_name,privilege_name;
   END IF;
  END LOOP;
 END LOOP;
 FOREACH privilege_name IN ARRAY ARRAY['SELECT','INSERT','DELETE'] LOOP
  IF NOT has_table_privilege('service_role','public.connect_peer_signals',privilege_name) THEN
   RAISE EXCEPTION 'service_role is missing % on connect_peer_signals',privilege_name;
  END IF;
 END LOOP;
 IF has_table_privilege('service_role','public.connect_peer_signals','UPDATE') THEN
  RAISE EXCEPTION 'service_role must not have unrestricted UPDATE on signaling envelopes';
 END IF;
 IF NOT has_column_privilege('service_role','public.connect_peer_signals','acknowledged_at','UPDATE') THEN
  RAISE EXCEPTION 'service_role is missing column-scoped acknowledgment permission';
 END IF;
 IF has_column_privilege('service_role','public.connect_peer_signals','envelope','UPDATE') THEN
  RAISE EXCEPTION 'service_role must not mutate signed envelope contents';
 END IF;
 IF has_function_privilege('anon','public.enforce_connect_peer_signal_capacity()','EXECUTE')
 OR has_function_privilege('authenticated','public.enforce_connect_peer_signal_capacity()','EXECUTE')
 OR has_function_privilege('public','public.enforce_connect_peer_signal_capacity()','EXECUTE') THEN
  RAISE EXCEPTION 'browser/public roles must not execute the capacity trigger function directly';
 END IF;
END $$;

-- Identity rotation versions must be monotonic and the table remains service-role-only.
INSERT INTO public.connect_peer_identities(user_id,public_key,fingerprint,key_version) VALUES ('10000000-0000-4000-8000-000000000001',repeat('A',90),repeat('a',64),1);
UPDATE public.connect_peer_identities SET key_version=2,updated_at=clock_timestamp() WHERE user_id='10000000-0000-4000-8000-000000000001';
DO $$ BEGIN IF (SELECT key_version FROM public.connect_peer_identities WHERE user_id='10000000-0000-4000-8000-000000000001')<>2 THEN RAISE EXCEPTION 'identity key version did not advance'; END IF; IF has_table_privilege('anon','public.connect_peer_identities','SELECT') OR has_table_privilege('authenticated','public.connect_peer_identities','SELECT') OR NOT has_table_privilege('service_role','public.connect_peer_identities','UPDATE') THEN RAISE EXCEPTION 'identity registry privilege boundary is incorrect'; END IF; END $$;

-- The database owns creation time and clamps every queued envelope to two minutes.
DO $$
DECLARE stored_created timestamptz; stored_expiry timestamptz;
BEGIN
 INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
 VALUES ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003',900,'EEEEEEEEEEEEEEEEEEEEEE==','{}'::jsonb,clock_timestamp()+interval '10 minutes');
 SELECT created_at,expires_at INTO stored_created,stored_expiry FROM public.connect_peer_signals
 WHERE from_user_id='10000000-0000-4000-8000-000000000002' AND sequence=900;
 IF stored_created IS NULL OR stored_expiry>stored_created+interval '2 minutes' OR stored_expiry<=stored_created THEN
  RAISE EXCEPTION 'database did not enforce the two-minute signal lifetime';
 END IF;
 DELETE FROM public.connect_peer_signals WHERE from_user_id='10000000-0000-4000-8000-000000000002' AND sequence=900;
 BEGIN
  INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
  VALUES ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003',901,'FFFFFFFFFFFFFFFFFFFFFF==','{}'::jsonb,clock_timestamp()-interval '1 second');
  RAISE EXCEPTION 'expired signal insert unexpectedly succeeded';
 EXCEPTION WHEN SQLSTATE '22023' THEN
  NULL;
 END;
END $$;
