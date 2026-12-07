"use client";

import { ArrowRight, LoaderCircle, LogOut } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signOut, useSession } from "next-auth/react";
import { useState } from "react";

import { DiscordIcon } from "@/app/ui/brand-icons";
import Button from "@/app/ui/button";

export default function SignIn() {
    const { data: session, status } = useSession();

    const searchParams = useSearchParams();
    const router = useRouter();

    const [isLoading, setIsLoading] = useState(false);

    const callbackUrl = searchParams.get("callbackUrl");
    const error = searchParams.get("error");

    const handleLogin = async () => {
        setIsLoading(true);
        await signIn("discord", { callbackUrl: callbackUrl || "/sign-in" });
    };

    const handleLogout = async () => {
        setIsLoading(true);
        await signOut({ callbackUrl: "/sign-in" });
    };

    if (status === "loading") {
        return <div className="p-20 text-center opacity-50">Yükleniyor...</div>;
    }

    return (
        <div className="flex flex-col items-center justify-center p-12 backdrop-blur-md border border-white/10 rounded-md">
            <div className="w-full max-w-87.5 flex flex-col gap-4 text-center">
                {status === "authenticated" ? (
                    <>
                        <div>
                            <span className="text-xl font-bold text-white">Oturum Açık</span>
                            <p className="text-sm text-gray-400 mt-1">
                                <span className="text-white font-medium">{session.user?.name}</span> olarak giriş
                                yaptınız.
                            </p>
                        </div>
                        <Button onClick={() => router.push(callbackUrl || "/")}>
                            <div className="flex items-center justify-center gap-2">
                                <span>Devam Et</span>
                                <ArrowRight />
                            </div>
                        </Button>
                        <Button onClick={handleLogout}>
                            <div className="flex items-center justify-center gap-2 text-red-400">
                                <span>Çıkış Yap</span>
                                <LogOut />
                            </div>
                        </Button>
                    </>
                ) : (
                    <>
                        <div>
                            <span className="text-2xl font-bold text-white">Giriş Yap</span>
                            <p className="text-sm text-gray-400 mt-1">Kendi verilerinizi görmek için giriş yapınız.</p>
                        </div>
                        {!!error && (
                            <div className="text-sm text-red-300 bg-red-500/10 p-3 rounded-sm border border-red-500/20">
                                Bir hata oluştu. Lütfen daha sonra tekrar deneyiniz. Hatanın devam etmesi durumunda
                                yetkililere başvurunuz.
                            </div>
                        )}
                        <Button onClick={handleLogin} disabled={isLoading}>
                            {isLoading ? (
                                <span>
                                    <LoaderCircle className="animate-spin animate-" /> Bağlanıyor...
                                </span>
                            ) : (
                                <span>
                                    <DiscordIcon className="size-[1.25em]" /> Discord ile Bağlan
                                </span>
                            )}
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}
