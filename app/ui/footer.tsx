import { Server } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

import { GithubIcon } from "@/app/ui/brand-icons";

const links = [
    { href: "/github", icon: GithubIcon, label: "GitHub" },
    { href: "/status", icon: Server, label: "Sunucu Durumu" },
];

export default function Footer() {
    return (
        <div className="flex w-full items-center justify-center py-4 gap-4 text-sm">
            {links.map(({ href, icon: Icon, label }, index) => (
                <Fragment key={href}>
                    <Link
                        href={href}
                        prefetch={false}
                        className="opacity-80 hover:opacity-100 transition-opacity"
                        target="_blank"
                        rel="noreferrer external"
                    >
                        <div className="flex fex-row items-center justify-center gap-1">
                            <Icon className="size-4 text-white" />
                            <span>{label}</span>
                        </div>
                    </Link>
                    {index !== links.length - 1 && <div className="w-px h-5 bg-white opacity-20"></div>}
                </Fragment>
            ))}
        </div>
    );
}
