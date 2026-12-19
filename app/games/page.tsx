"use client";
import {useState} from "react";
import Link from "next/link";
import InstantGame from "../InstantGame";
import FallingBlocks from "../FallingBlocks";
import {GAME_TOOL_IDS} from "@/lib/tool-curation";

const games=[
 {id:"game-snake",label:"பாம்பு / Snake"},{id:"game-falling-blocks",label:"விழும் கட்டங்கள் / Falling Blocks"},
 {id:"game-tic-tac-toe",label:"மூன்று கட்டம் / Tic Tac Toe"},{id:"game-memory",label:"நினைவாற்றல் / Memory Match"},
 {id:"game-2048",label:"எண் புதிர் / 2048"},{id:"game-lights-out",label:"விளக்குப் புதிர் / Lights Out"},
 {id:"game-simon",label:"வரிசை நினைவகம் / Simon"},{id:"game-reaction",label:"எதிர்வினை / Reaction Test"},
 {id:"game-number-guess",label:"எண்ணைக் கண்டுபிடி / Number Guess"},{id:"game-rock-paper-scissors",label:"கல் காகிதம் கத்தரி / Rock Paper Scissors"},
] as const;
const initialGame:Record<string,number>={"game-snake":0,"game-tic-tac-toe":2,"game-memory":3,"game-2048":4,"game-lights-out":5,"game-simon":6,"game-reaction":7,"game-number-guess":8,"game-rock-paper-scissors":9};
export default function GamesPage(){
 const [selected,setSelected]=useState<string>(GAME_TOOL_IDS[0]);
 return <main className="min-h-screen bg-paper px-4 py-8 text-ink"><div className="mx-auto max-w-3xl">
  <Link href="/" className="text-sm text-terracotta">← முகப்புக்குத் திரும்பு / Back to home</Link>
  <h1 className="tamil mt-5 text-3xl font-semibold">விளையாட்டுகள் / Games</h1>
  <p className="mt-2 text-sm text-mutedink">தனிப் பக்கத்தில் விளையாடுங்கள் / Play in a separate space</p>
  <label className="mt-5 block text-sm">விளையாட்டைத் தேர்ந்தெடு / Choose a game
   <select className="mt-2 w-full rounded-xl border border-line bg-white p-3" value={selected} onChange={e=>setSelected(e.target.value)}>
    {games.map(game=><option key={game.id} value={game.id}>{game.label}</option>)}
   </select>
  </label>
  <section className="mt-4 rounded-2xl border border-line bg-white p-4" aria-label="Selected game">
   {selected==="game-falling-blocks"?<FallingBlocks language="ta"/>:<InstantGame key={selected} initialGame={initialGame[selected]}/>}
  </section>
 </div></main>;
}
