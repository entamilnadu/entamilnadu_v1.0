import type { ModelManifest } from './model-manager';

export interface DeviceCapabilities {
  webgpu: boolean;
  wasm: boolean;
  memoryGiB: number | null;
  freeStorageBytes: number | null;
}

export async function detectDevice(): Promise<DeviceCapabilities> {
  const result: DeviceCapabilities = {
    webgpu: false, wasm: typeof WebAssembly !== 'undefined',
    memoryGiB: null, freeStorageBytes: null,
  };
  if (typeof navigator === 'undefined') return result;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    gpu?: { requestAdapter(): Promise<unknown> };
  };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0)
    result.memoryGiB = nav.deviceMemory;
  try { result.webgpu = !!(await nav.gpu?.requestAdapter()); } catch {}
  try {
    const estimate = await nav.storage?.estimate();
    if (typeof estimate?.quota === 'number' && typeof estimate.usage === 'number')
      result.freeStorageBytes = Math.max(0, estimate.quota - estimate.usage);
  } catch {}
  return result;
}

export function validManifest(m: ModelManifest): boolean {
  return /^[a-zA-Z0-9._-]{1,128}$/.test(m.id) &&
    /^[a-zA-Z0-9._-]{1,128}$/.test(m.revision) &&
    (m.runtime === 'webgpu' || m.runtime === 'wasm') &&
    Number.isSafeInteger(m.bytes) && m.bytes > 0 &&
    /^[a-f0-9]{64}$/i.test(m.sha256);
}

export function assessModel(m: ModelManifest, device: DeviceCapabilities):
  'incompatible' | 'unknown' | 'candidate' {
  if (!validManifest(m) || !device[m.runtime]) return 'incompatible';
  if (device.freeStorageBytes === null) return 'unknown';
  if (device.freeStorageBytes < m.bytes) return 'incompatible';
  // Storage and runtime alone do not prove sufficient inference memory.
  return 'candidate';
}

export async function verifyModelBytes(m: ModelManifest, bytes: ArrayBuffer): Promise<boolean> {
  if (!validManifest(m) || bytes.byteLength !== m.bytes) return false;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
  return hex === m.sha256.toLowerCase();
}

/** Conservative admission for a browser-resident GGUF model. A missing memory/storage
 * estimate is not treated as proof that a large model is safe to download.
 */
export function assessGgufModel(bytes:number,device:DeviceCapabilities):
 'incompatible'|'unknown'|'candidate'{
 if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>1024*1024*1024||!device.wasm)return 'incompatible';
 if(device.memoryGiB===null||device.freeStorageBytes===null)return 'unknown';
 const minimumMemory=bytes>=384*1024*1024?8:4;
 if(device.memoryGiB<minimumMemory||device.freeStorageBytes<Math.ceil(bytes*1.25))return 'incompatible';
 return 'candidate';
}
