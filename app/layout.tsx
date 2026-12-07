import "@/app/styles/globals.css";

import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import Image from "next/image";
import { Suspense } from "react";

import background from "@/app/images/background-progressive.jpeg";
import Footer from "@/app/ui/footer";
import NavLinks from "@/app/ui/nav-links";
import { Providers } from "@/app/ui/provider";
import SignInButton from "@/app/ui/sign-in-button";

export { metadata } from "@/app/metadata";

type RootLayoutProps = { children: React.ReactNode };

export default function RootLayout({ children }: RootLayoutProps) {
    return (
        <html lang="tr">
            <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans text-white`}>
                <div className="w-screen h-screen overflow-y-auto scrollbar-hidden">
                    <Providers>
                        <div className="fixed right-4 top-4 text-sm z-100">
                            <SignInButton />
                        </div>
                        <div className="w-screen h-screen flex flex-col overflow-x-hidden scrollbar-thumb-gray scrollbar-track-transparent">
                            <Suspense>
                                <NavLinks />
                            </Suspense>
                            <div className="flex-1 flex flex-col items-center px-6 pb-6">{children}</div>
                        </div>
                    </Providers>
                    <div className="w-screen h-screen fixed top-0 left-0 -z-50 pointer-events-none">
                        <Image
                            className="w-full h-full object-cover object-top-left"
                            src={background}
                            alt="Website background"
                            quality={100}
                            priority
                        />
                    </div>
                    <Footer />
                </div>
            </body>
        </html>
    );
}
