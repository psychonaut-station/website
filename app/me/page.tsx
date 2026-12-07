import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getVerifiedCkey } from "@/app/lib/auth";
import { getPlayer } from "@/app/lib/data";
import Player from "@/app/ui/player";

async function Me() {
    const player = await getPlayer(await getVerifiedCkey());

    if (!player) notFound();

    return <Player player={player}></Player>;
}

export default async function Page() {
    return (
        <Suspense>
            <Me />
        </Suspense>
    );
}
