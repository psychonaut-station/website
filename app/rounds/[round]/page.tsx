import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { parseRoundStats } from "@/app/lib/conversion";
import { getBasicRound, getLogJson, getLogText, getRound } from "@/app/lib/data";
import type { RawRoundStats } from "@/app/lib/definitions";
import { sanitizeGameHtml } from "@/app/lib/sanitize";
import { openGraph, title } from "@/app/metadata";
import Round from "@/app/ui/round";

type Props = {
    params: Promise<{
        round: string;
    }>;
};

function parseRoundId(segment: string): number | null {
    return /^\d+$/.test(segment) ? Number(segment) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const roundId = parseRoundId((await params).round);

    if (roundId === null) {
        return { title: "404", openGraph };
    }

    let round: Awaited<ReturnType<typeof getBasicRound>>;

    try {
        round = await getBasicRound(roundId);
    } catch {
        return {
            title: "500",
            openGraph,
        };
    }

    return {
        title: round ? `Round ${roundId}` : "404",
        openGraph: {
            ...openGraph,
            title: round ? `Round ${roundId} – ${title}` : undefined,
        },
    };
}

async function DynamicPage({ params }: Props) {
    const roundId = parseRoundId((await params).round);

    if (roundId === null) {
        notFound();
    }

    const round = await getRound(roundId);

    if (!round) {
        notFound();
    }

    const reportFile = round.log_files.find(
        (log) => log.name.startsWith("round_end_data.html") && log.src !== undefined
    );
    const statsFile = round.log_files.find(
        (log) => log.name.startsWith("round_end_data.json") && log.src !== undefined
    );

    const rawReport = reportFile?.src ? await getLogText(reportFile.src) : null;
    const report = rawReport && sanitizeGameHtml(rawReport);

    const stats = statsFile?.src ? await getLogJson<RawRoundStats>(statsFile.src) : null;
    let parsedStats: Awaited<ReturnType<typeof parseRoundStats>> | null = null;

    if (stats) {
        try {
            parsedStats = await parseRoundStats(stats);
        } catch (error) {
            console.error(`Round stats ${statsFile?.src}:`, error);
        }
    }

    const fullRound = { ...round, roundend_stats: parsedStats };

    return <Round round={fullRound} roundReport={report} github={process.env.SERVER_GITHUB} />;
}

export default async function Page({ params }: Props) {
    return (
        <Suspense>
            <DynamicPage params={params} />
        </Suspense>
    );
}
