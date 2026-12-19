import LocationProvider from "./LocationProvider";
import type { Metadata } from "next";
import { Noto_Sans_Tamil, Inter } from "next/font/google";
import { SpeedInsights } from '@vercel/speed-insights/next';
import "./globals.css";
const tamil=Noto_Sans_Tamil({subsets:["tamil"],variable:"--font-tamil",display:"swap"});
const inter=Inter({subsets:["latin"],variable:"--font-inter",display:"swap"});
export const metadata:Metadata={title:"entamilnadu.ai — உங்கள் தமிழ் AI பணியிடம்",description:"தமிழில் எழுத, கற்க, உருவாக்க மற்றும் வேலைகளை எளிதாக்க ஒரே AI தளம்.",applicationName:"entamilnadu.ai",icons:{icon:"/brand-logo.svg",apple:"/brand-logo.svg"},metadataBase:new URL(process.env.NEXT_PUBLIC_APP_URL||"https://entamilnadu.ai")};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ta" className={`${tamil.variable} ${inter.variable}`}><body><LocationProvider>{children}</LocationProvider><SpeedInsights /></body></html>;}