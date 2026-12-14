-- Manual migration: apply only after reviewing the current Supabase schema.
-- Existing model approvals remain unchanged; this widens the manifest format and byte ceiling.
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_format_check;
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_bytes_check;
alter table public.platform_approved_models
 add constraint platform_approved_models_format_check
 check (format in ('artifact','wasm-abi-v1','gguf'));
alter table public.platform_approved_models
 add constraint platform_approved_models_bytes_check
 check (
  (format='artifact' and bytes>0 and bytes<=67108864) or
  (format='wasm-abi-v1' and runtime='wasm' and bytes>0 and bytes<=8388608) or
  (format='gguf' and runtime='wasm' and bytes>0 and bytes<=1073741824)
 );
