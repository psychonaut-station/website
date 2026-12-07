import { Suspense } from "react";

import { getVerifiedCkey } from "@/app/lib/auth";
import Friends from "@/app/ui/player/friends";

async function FriendsPage() {
    const ckey = await getVerifiedCkey();
    return <Friends ckey={ckey} />;
}

export default async function Page() {
    return (
        <Suspense>
            <FriendsPage />
        </Suspense>
    );
}
