-- Manual migration after model-catalogue-gguf.sql. Preserves approvals and RLS.
begin;
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_format_check;
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_bytes_check;
alter table public.platform_approved_models
 add constraint platform_approved_models_format_check
 check (format in ('artifact','wasm-abi-v1','gguf','onnx-byte-v1'));
alter table public.platform_approved_models
 add constraint platform_approved_models_bytes_check
 check (
  (format='onnx-byte-v1' and runtime='wasm' and bytes>0 and bytes<=67108864 and revision ~ '^[a-fA-F0-9]{40}$' and split_part(url,'/',7)=revision and right(url,5)='.onnx') or (format='artifact' and bytes>0 and bytes<=67108864) or
  (format='wasm-abi-v1' and runtime='wasm' and bytes>0 and bytes<=8388608) or
  (format='gguf' and runtime='wasm' and bytes>0 and bytes<=1073741824)
 );

commit;
