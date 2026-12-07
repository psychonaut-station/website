import { Suspense } from "react";

import { getVerifiedCkey } from "@/app/lib/auth";
import Tickets from "@/app/ui/player/tickets";

async function TicketsPage() {
    const ckey = await getVerifiedCkey();
    return <Tickets ckey={ckey} />;
}

export default async function Page() {
    return (
        <Suspense>
            <TicketsPage />
        </Suspense>
    );
}
