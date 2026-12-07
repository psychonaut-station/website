import { Suspense } from "react";

import { getVerifiedCkey } from "@/app/lib/auth";
import Rounds from "@/app/ui/player/rounds";

async function RoundsPage() {
    const ckey = await getVerifiedCkey();
    return <Rounds ckey={ckey} />;
}

export default async function Page() {
    return (
        <Suspense>
            <RoundsPage />
        </Suspense>
    );
}
