const assert=require('node:assert/strict');
const {fitWindow,cascadeWindow,dragWindow,resizeWindow}=require('./build/window-geometry.js');
for(const b of [{width:1000,height:700},{width:320,height:200},{width:100,height:80}]){
 for(let i=0;i<20;i++){
  const g=cascadeWindow(i,b);
  for(const v of [g,dragWindow(g,9999,9999,b),dragWindow(g,-9999,-9999,b),resizeWindow(g,9999,9999,b),resizeWindow(g,-9999,-9999,b),fitWindow({x:900,y:900,w:1000,h:1000},b)]){
   assert(v.x>=0&&v.y>=0&&v.w>0&&v.h>0&&v.x+v.w<=b.width&&v.y+v.h<=b.height);
  }
 }
}
console.log('360 geometry boundary checks passed');
