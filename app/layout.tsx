import type { Metadata } from "next";
import { Suspense } from "react";
import { FasalApp } from "../components/FasalApp";
import "./globals.css";
import "./professional.css";
import "./welcome.css";

export const metadata: Metadata = {
  title: {default:"FasalFlow — Farm-to-kitchen procurement",template:"%s | FasalFlow"},
  description:"A farm-to-institution produce procurement workspace for institutional kitchens.",
  icons:{icon:"/favicon.svg"},
  openGraph:{title:"FasalFlow",description:"Fresh from the farm. Straight to your kitchen.",type:"website"}
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><head>
    <script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('ff-theme')==='dark'?'dark':'light'}catch(e){}"}}/>
  </head><body><Suspense fallback={<div className="loading-screen">Opening FasalFlow…</div>}><FasalApp/></Suspense>{children}</body></html>;
}
