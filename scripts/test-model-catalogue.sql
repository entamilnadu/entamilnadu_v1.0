-- Isolated CI database only, after the catalogue schema and upgrade scripts.
begin;
do $$
declare
 rev text := repeat('c',40);
 source text := 'https://huggingface.co/fixture/tamil/resolve/'||rev||'/decoder.onnx';
begin
 if not (select relrowsecurity from pg_class where oid='public.platform_approved_models'::regclass)
    or has_table_privilege('authenticated','public.platform_approved_models','INSERT')
    or has_table_privilege('anon','public.platform_approved_models','SELECT') then
  raise exception 'Unexpected public catalogue privileges';
 end if;
 insert into public.platform_approved_models(id,revision,runtime,format,bytes,sha256,label,url)
 values('decoder-test',rev,'wasm','onnx-byte-v1',1024,repeat('a',64),'Decoder',source);
 if (select approved from public.platform_approved_models where id='decoder-test') then
  raise exception 'New graph was automatically approved';
 end if;
 update public.platform_approved_models set approved=true where id='decoder-test';
 begin
  update public.platform_approved_models set format='artifact' where id='decoder-test';
  raise exception 'Mutable format';
 exception when check_violation then null;
 end;
 begin
  insert into public.platform_approved_models(id,revision,runtime,format,bytes,sha256,label,url)
  values('bad-rev',repeat('d',40),'wasm','onnx-byte-v1',1024,repeat('a',64),'Decoder',source);
  raise exception 'Revision mismatch accepted';
 exception when check_violation then null;
 end;
 begin
  insert into public.platform_approved_models(id,revision,runtime,format,bytes,sha256,label,url)
  values('large',rev,'wasm','onnx-byte-v1',67108865,repeat('a',64),'Decoder',source);
  raise exception 'Oversized decoder accepted';
 exception when check_violation then null;
 end;
 update public.platform_approved_models set approved=false where id='decoder-test';
end $$;
rollback;
