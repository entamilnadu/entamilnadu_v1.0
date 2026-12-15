TRUNCATE public.connect_peer_signals;
INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
SELECT '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003',g,repeat('A',21)||substr('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',g,1)||'==','{}'::jsonb,clock_timestamp()+interval '2 minutes' FROM generate_series(1,49) g;
DO $$ DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM public.connect_peer_signals WHERE to_user_id='10000000-0000-4000-8000-000000000003' AND expires_at>clock_timestamp(); IF n<>49 THEN RAISE EXCEPTION 'expected 49 pending rows, got %',n; END IF; END $$;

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
  RAISE EXCEPTION 'service_role must not update immutable signaling envelopes';
 END IF;
 IF has_function_privilege('anon','public.enforce_connect_peer_signal_capacity()','EXECUTE')
 OR has_function_privilege('authenticated','public.enforce_connect_peer_signal_capacity()','EXECUTE')
 OR has_function_privilege('public','public.enforce_connect_peer_signal_capacity()','EXECUTE') THEN
  RAISE EXCEPTION 'browser/public roles must not execute the capacity trigger function directly';
 END IF;
END $$;
