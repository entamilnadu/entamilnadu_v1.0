"use client";
import {useState,useEffect,useCallback} from "react";
const W=10,H=20;
const shapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]]];
type Piece={shape:number[][];x:number;y:number;color:number};
const spawn=():Piece=>{const i=Math.floor(Math.random()*shapes.length);return {shape:shapes[i],x:3,y:0,color:i+1}};
const empty=()=>Array<number>(W*H).fill(0);
const fits=(b:number[],p:Piece)=>p.shape.every((r,y)=>r.every((v,x)=>!v||(p.x+x>=0&&p.x+x<W&&p.y+y>=0&&p.y+y<H&&!b[(p.y+y)*W+p.x+x])));
type State={board:number[];piece:Piece;score:number;over:boolean;paused:boolean};
const initial=():State=>({board:empty(),piece:spawn(),score:0,over:false,paused:true});
function step(s:State,action:string):State{
 if(action==="pause")return {...s,paused:!s.paused};
 if(s.over||s.paused)return s;
 let p={...s.piece};
 if(action==="rotate"){p.shape=p.shape[0].map((_,i)=>p.shape.map(r=>r[i]).reverse());for(const dx of [0,-1,1,-2,2]){const q={...p,x:p.x+dx};if(fits(s.board,q))return {...s,piece:q};}return s;}
 if(action==="left"||action==="right"){p.x+=action==="left"?-1:1;return fits(s.board,p)?{...s,piece:p}:s;}
 if(action==="drop"){while(fits(s.board,{...p,y:p.y+1}))p.y++;}else{p.y++;if(fits(s.board,p))return {...s,piece:p};p.y--;}
 const b=[...s.board];p.shape.forEach((r,y)=>r.forEach((v,x)=>{if(v)b[(p.y+y)*W+p.x+x]=p.color;}));
 const rows=Array.from({length:H},(_,i)=>b.slice(i*W,(i+1)*W)).filter(r=>!r.every(Boolean));const cleared=H-rows.length;
 const board=[...Array<number>(cleared*W).fill(0),...rows.flat()];const piece=spawn();return {...s,board,piece,score:s.score+cleared*100,over:!fits(board,piece)};
}
export default function FallingBlocks({language}:{language:"ta"|"en"}){
 const [s,set]=useState<State>(initial);const tr=(ta:string,en:string)=>language==="ta"?ta:en;
 const act=useCallback((a:string)=>set(v=>step(v,a)),[]);
 useEffect(()=>{if(s.paused||s.over)return;const t=setInterval(()=>act("down"),550);return()=>clearInterval(t)},[s.paused,s.over,act]);
 useEffect(()=>{const handler=(e:KeyboardEvent)=>{const a:Record<string,string>={ArrowLeft:"left",ArrowRight:"right",ArrowDown:"down",ArrowUp:"rotate"," ":"drop"};if(a[e.key]&&!(e.target instanceof HTMLInputElement)){e.preventDefault();act(a[e.key]);}};window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler)},[act]);
 const b=[...s.board];if(!s.over)s.piece.shape.forEach((r,y)=>r.forEach((v,x)=>{if(v)b[(s.piece.y+y)*W+s.piece.x+x]=s.piece.color;}));
 const colors=["transparent","#0891b2","#ca8a04","#9333ea","#2563eb","#ea580c","#16a34a","#dc2626"];
 return <section className="space-y-3"><h3>{tr("விழும் கட்டங்கள்","Falling Blocks")} · {s.score}</h3><div role="status">{s.over?tr("ஆட்டம் முடிந்தது","Game over"):s.paused?tr("இடைநிறுத்தம்","Paused"):""}</div><div className="grid gap-px mx-auto max-w-[240px] border" style={{gridTemplateColumns:"repeat(10,1fr)"}} aria-label={tr("விளையாட்டு கட்டம்","Game board")}>{b.map((v,i)=><div key={i} className="aspect-square border border-current/10" style={{background:colors[v]}}/>)}</div><div className="flex flex-wrap gap-2 justify-center">{[["left","←"],["right","→"],["rotate","↻"],["down","↓"],["drop",tr("விடு","Drop")]].map(([a,label])=><button key={a} className="border rounded p-3" onClick={()=>act(a)}>{label}</button>)}<button className="border rounded p-3" onClick={()=>act("pause")}>{s.paused?tr("தொடங்கு","Start"):tr("இடைநிறுத்து","Pause")}</button><button className="border rounded p-3" onClick={()=>set(initial())}>{tr("மீண்டும்","Restart")}</button></div></section>;
}
