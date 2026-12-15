TRUNCATE public.connect_peer_signals;
INSERT INTO public.connect_peer_signals(from_user_id,to_user_id,sequence,nonce,envelope,expires_at)
SELECT '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003',g,repeat('A',21)||substr('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',g,1)||'==','{}'::jsonb,clock_timestamp()+interval '2 minutes' FROM generate_series(1,49) g;
DO $$ DECLARE n bigint; BEGIN SELECT count(*) INTO n FROM public.connect_peer_signals WHERE to_user_id='10000000-0000-4000-8000-000000000003' AND expires_at>clock_timestamp(); IF n<>49 THEN RAISE EXCEPTION 'expected 49 pending rows, got %',n; END IF; END $$;
