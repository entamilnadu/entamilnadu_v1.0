// Pure geometry for the desktop window manager. Coordinates are workspace-relative.
export type Bounds = { width: number; height: number };
export type Geometry = { x: number; y: number; w: number; h: number };
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export function fitWindow(g: Geometry, b: Bounds): Geometry {
  const width = Math.max(1, b.width), height = Math.max(1, b.height);
  const w = clamp(g.w, Math.min(240, width), width);
  const h = clamp(g.h, Math.min(160, height), height);
  return { x: clamp(g.x, 0, width-w), y: clamp(g.y, 0, height-h), w, h };
}
export function cascadeWindow(index: number, b: Bounds): Geometry {
  const offset = (Math.max(0,index) % 8) * 24;
  return fitWindow({x:24+offset,y:20+offset,w:720,h:550},b);
}
export function dragWindow(g: Geometry, dx: number, dy: number, b: Bounds): Geometry {
  return fitWindow({...g,x:g.x+dx,y:g.y+dy},b);
}
export function resizeWindow(g: Geometry, dx: number, dy: number, b: Bounds): Geometry {
  const base=fitWindow(g,b);
  return {...base,w:clamp(base.w+dx,Math.min(240,base.w),Math.max(base.w,b.width-base.x)),h:clamp(base.h+dy,Math.min(160,base.h),Math.max(base.h,b.height-base.y))};
}
