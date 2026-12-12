import type { Metadata } from "next";
import Link from "next/link";
import { EnTamizhagamFeed } from "./view";
import { fetchTamizhagamFeed } from "./feed";

export const metadata:Metadata={
 title:"என் தமிழகம் | entamilnadu.ai",
 description:"தமிழ்நாட்டின் சரிபார்க்கப்பட்ட மாவட்டச் செய்திகள், அரசு அறிவிப்புகள் மற்றும் மக்கள் சேவைகள் — என் தமிழகம்."
};

export default async function EnTamizhagamPage(){
 const feed=await fetchTamizhagamFeed();
 return <main className="min-h-screen bg-paper text-ink">
  <div className="mx-auto max-w-5xl px-4 py-5 md:px-8">
   <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
    <Link href="/" className="font-semibold tracking-tight">entamilnadu.ai</Link>
    <Link href="/" className="focus-ring rounded-lg border border-line bg-white px-4 py-2 text-xs hover:bg-sidebar">← AI பணியிடம்</Link>
   </header>
   <section className="py-9 md:py-12">
    <div className="mb-3 inline-block rounded-full bg-[#f3e5df] px-3 py-1 text-xs text-terracotta">தமிழகத் தகவல் மையம்</div>
    <h1 className="tamil text-3xl font-semibold md:text-4xl">என் தமிழகம்</h1>
    <p className="tamil mt-2 max-w-2xl text-sm text-mutedink">தமிழகச் செய்திகள், அரசு அறிவிப்புகள், கல்வி, மின்தடை மற்றும் மக்கள் சேவைகளை ஒரே இடத்தில் அறியுங்கள்.</p>
   </section>
   <EnTamizhagamFeed feed={feed}/>
   <footer className="mt-12 border-t border-line py-6 text-xs text-mutedink">தகவல்கள் அசல் ஆதாரங்களுடன் வழங்கப்படும். அரசு அறிவிப்புகள் மற்றும் அவசரத் தகவல்களை அதிகாரப்பூர்வ இணையதளங்களில் உறுதிசெய்யவும்.</footer>
  </div>
 </main>;
}
