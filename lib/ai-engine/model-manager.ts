// Browser-first lifecycle contract adapted from MouliLocalAgent installation/progress state.
// Runtime implementations must verify approved manifests before reporting readiness.
export type ModelStatus = 'absent' | 'downloading' | 'verifying' | 'ready' | 'error';
export interface ModelManifest {
  readonly id: string;
  readonly revision: string;
  readonly runtime: 'webgpu' | 'wasm';
  readonly bytes: number;
  readonly sha256: string;
}
export interface ModelState {
  readonly status: ModelStatus;
  readonly receivedBytes: number;
  readonly totalBytes: number;
}
export function modelProgress(state: ModelState): number {
  if (state.status === 'ready') return 1;
  if (!Number.isFinite(state.totalBytes) || state.totalBytes <= 0 ||
      !Number.isFinite(state.receivedBytes)) return 0;
  return Math.max(0, Math.min(0.99, state.receivedBytes / state.totalBytes));
}
export interface BrowserModelRuntime {
  inspect(manifest: ModelManifest): Promise<ModelState>;
  install(manifest: ModelManifest, signal: AbortSignal,
    onProgress: (state: ModelState) => void, revalidate?:()=>Promise<void>): Promise<void>;
  remove(manifest: ModelManifest): Promise<void>;
  /** Read weights only after revalidating SHA-256; this does not imply a runnable adapter. */
  readVerified(manifest: ModelManifest): Promise<ArrayBuffer>;
}
