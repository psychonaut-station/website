"use client";

import clsx from "clsx/lite";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Line, Tooltip, type TooltipContentProps, XAxis, YAxis } from "recharts";
import useSWRImmutable from "swr/immutable";
import { useDebounce } from "use-debounce";

import { useScrollInto } from "@/app/hooks/useScrollInto";
import { threatTiers } from "@/app/lib/constants";
import type { Citation, Death, OverviewData } from "@/app/lib/definitions";
import fetcher from "@/app/lib/fetcher";
import { withUniqueKeys } from "@/app/lib/keys";
import { minutesToHours } from "@/app/lib/time";
import { LineChart } from "@/app/ui/chart";
import { Pagination } from "@/app/ui/navigation";

export default function Statistics({ statistics }: { statistics: OverviewData[] }) {
    return (
        <div className="w-full flex-1 flex flex-col items-center gap-5 px-2 pt-8 sm:px-14 lg:px-54">
            <div className="w-full flex flex-col items-center gap-5">
                <span className="text-center text-3xl font-bold mb-4">Genel Bakış</span>
                <Overview overview={statistics} />
            </div>
            <div className="w-full flex flex-col items-center gap-5">
                <span className="text-center text-3xl font-bold mb-4">Olaylar</span>
                <Events />
            </div>
        </div>
    );
}

const overviewCategories = {
    players: "Oyuncular",
    duration: "Round Süresi",
    dynamic_tier: "Tehdit",
    deaths: "Ölümler",
    citations: "Sabıkalar",
    antagonist_count: "Düşmanlar",
};

type OverviewCategory = keyof typeof overviewCategories;

// categories drawn with a second line, in the order the tooltip reads them
const secondaryLines: Partial<Record<OverviewCategory, { key: keyof OverviewData; stroke: string }>> = {
    players: { key: "readied_players", stroke: "#fcdf76" },
    citations: { key: "crimes", stroke: "#fc7a76ff" },
    antagonist_count: { key: "unique_antagonist_count", stroke: "#fc7a76ff" },
};

function Overview({ overview }: { overview: OverviewData[] }) {
    const [selectedCategory, setSelectedCategory] = useState<OverviewCategory>("players");
    const [nightHours, setNightHours] = useState(false);

    const filtered = useMemo(
        () =>
            overview
                .filter((round) => {
                    if (!nightHours) {
                        const time = new Date(`${round.time} GMT+0`);
                        const hours = time.getUTCHours();
                        // 12:00 - 00:00 GMT+3
                        if (!(hours >= 9 && hours < 21)) return false;
                    }

                    return round.duration > 10;
                })
                .sort((a, b) => a.round_id - b.round_id),
        [overview, nightHours]
    );

    // recharts doesn't animate a line when only its dataKey changes (https://github.com/recharts/recharts/issues/5114)
    // so the lines read fixed keys and the data changes with the category instead
    const chartData = useMemo(() => {
        const secondary = secondaryLines[selectedCategory];
        return filtered.map((round) => ({
            round_id: round.round_id,
            value: round[selectedCategory],
            secondary: secondary && round[secondary.key],
        }));
    }, [filtered, selectedCategory]);
    const secondaryStroke = secondaryLines[selectedCategory]?.stroke;

    return (
        <div className="w-full flex flex-col md:flex-row">
            <div className="max-md:w-full h-min flex flex-col">
                <div className="max-md:w-full h-min p-4 bg-gray-700/10 rounded-sm">
                    <h2 className="mb-4 text-white text-lg font-bold text-center md:text-base">Kategoriler</h2>
                    <ul className="space-y-2">
                        {Object.entries(overviewCategories).map(([category, name]) => (
                            <li key={category}>
                                <button
                                    type="button"
                                    className={clsx(
                                        selectedCategory === category && "bg-gray-500",
                                        "w-full px-4 py-2 text-center cursor-pointer rounded-lg text-white hover:bg-gray-500 transition-colors text-nowrap"
                                    )}
                                    onClick={() => setSelectedCategory(category as OverviewCategory)}
                                >
                                    {name}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
                <span className="py-2 text-center" title="00:00 ile 12:00 arası">
                    <input type="checkbox" checked={nightHours} onChange={(e) => setNightHours(e.target.checked)} />
                    &nbsp;Gece saatleri
                </span>
            </div>
            <div className="max-md:w-full md:flex-1 rounded-xl overflow-x-hidden">
                <div className="w-full flex justify-center">
                    <LineChart data={chartData} margin={{ top: 5, right: 50, left: 0, bottom: 5 }}>
                        <XAxis dataKey="round_id" padding={{ left: 5, right: 5 }} />
                        <YAxis padding={{ bottom: 5 }} allowDecimals={false} />
                        <Tooltip
                            cursor={{ opacity: 0.1 }}
                            contentStyle={{ background: "transparent", border: "none" }}
                            itemStyle={{ color: "rgb(186 186 186)" }}
                            /* @ts-expect-error i couldnt figure out */
                            content={<OverviewTooltip category={selectedCategory} />}
                        />
                        <Line dataKey="value" dot={false} type="monotone" />
                        {secondaryStroke && (
                            <Line dataKey="secondary" dot={false} type="monotone" stroke={secondaryStroke} />
                        )}
                    </LineChart>
                </div>
            </div>
        </div>
    );
}

function OverviewTooltip({
    active,
    payload,
    label,
    category,
}: TooltipContentProps<number, string> & { category: OverviewCategory }) {
    if (active && payload?.length) {
        switch (category) {
            case "players":
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>Toplam: {payload[0].value} kişi</p>
                        <p>Ready: {payload[1]?.value ?? "0"} kişi</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
            case "duration":
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>{minutesToHours(payload[0].value ?? 0)}</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
            case "dynamic_tier":
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>{threatTiers[payload[0].value ?? 0]}</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
            case "deaths":
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>{`${payload[0].value} ölüm`}</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
            case "citations":
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>{`${payload[0].value} para cezası`}</p>
                        <p>{`${payload[1].value} suç kaydı`}</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
            case "antagonist_count":
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>{`${payload[0].value} düşman`}</p>
                        <p>{`${payload[1].value} farklı düşman`}</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
            default:
                return (
                    <div className="[&>p]:text-center [&>p]:text-gray-100 [&>p:last-child]:text-gray-400 [&>p:last-child]:text-sm">
                        <p>{payload[0].value}</p>
                        <p>{`Round ${label}`}</p>
                    </div>
                );
        }
    }

    return null;
}

const eventCategories = {
    deaths: "Ölümler",
    crimes: "Suç Kayıtları",
    citations: "Para Cezaları",
};

type EventCategory = keyof typeof eventCategories;

const pageSizeOptions = [10, 20, 30, 40] as const;

type PageSizeOption = (typeof pageSizeOptions)[number];

function Events() {
    const [selectedCategory, setSelectedCategory] = useState<EventCategory>("deaths");

    const [page, setPage] = useState(1);
    const [debouncedPage] = useDebounce(page, 200);
    const [pageSize, setPageSize] = useState<PageSizeOption>(20);

    type Data = { data: Death[] | Citation[]; total_count: number };
    const [optimisticEvents, setOptimisticEvents] = useState<Data | null>(null);
    const {
        data: events,
        error,
        isLoading,
    } = useSWRImmutable<Data>(`/api/events/${selectedCategory}?page=${debouncedPage}&fetch_size=${pageSize}`, fetcher);
    useSWRImmutable(`/api/events/${selectedCategory}?page=${debouncedPage + 1}&fetch_size=${pageSize}`, fetcher);

    useEffect(() => {
        if (events) setOptimisticEvents(events);
    }, [events]);

    // todo: sayfa değiştirip geri dönünce scroll yapmaması gerekirken yapıyor
    useScrollInto("events-navigation", optimisticEvents);

    return (
        <div className="w-full flex flex-col md:flex-row md:space-x-4">
            <div className="max-md:w-full h-min p-4 mb-4 bg-gray-700/10 rounded-sm">
                <h2 className="mb-4 text-white text-lg font-bold text-center md:text-base">Kategoriler</h2>
                <ul className="space-y-2">
                    {Object.entries(eventCategories).map(([category, name]) => (
                        <li key={category}>
                            <button
                                type="button"
                                className={clsx(
                                    selectedCategory === category && "bg-gray-500",
                                    "w-full px-4 py-2 text-center cursor-pointer rounded-lg text-white hover:bg-gray-500 transition-colors text-nowrap"
                                )}
                                onClick={() => setSelectedCategory(category as EventCategory)}
                            >
                                {name}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="max-md:w-full md:flex-1 bg-gray px-4 rounded-xl">
                {isLoading && !optimisticEvents && !error && (
                    <div className="w-full flex items-center justify-center">
                        <div className="w-12 h-12 flex items-center justify-center opacity-50">
                            <LoaderCircle className="size-[3em] animate-spin" />
                        </div>
                    </div>
                )}
                {!!optimisticEvents && (
                    <ul>
                        {withUniqueKeys(optimisticEvents.data, eventKey).map(({ key, item }) => (
                            <Event key={key} item={item} />
                        ))}
                    </ul>
                )}
                {!!error && (
                    <div className="w-full flex items-center justify-center">
                        <span className="text-red-500">An error has occurred: {error.message}</span>
                    </div>
                )}
                <Pagination
                    id="events-navigation"
                    page={page}
                    size={pageSize}
                    options={pageSizeOptions}
                    totalCount={optimisticEvents?.total_count}
                    loading={optimisticEvents !== null && isLoading}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size as PageSizeOption);
                        setPage(1);
                    }}
                />
            </div>
        </div>
    );
}

// events have no id, these fields together tell them apart, withUniqueKeys handles exact repeats
function eventKey(item: Death | Citation) {
    return "name" in item ? `${item.tod}:${item.name}` : `${item.timestamp}:${item.sender}:${item.recipient}`;
}

function Event({ item }: { item: Death | Citation }) {
    if ("name" in item) {
        return (
            <li className="p-4 mb-4 bg-gray-600/10 text-white rounded-sm">
                <div className="w-full flex flex-col">
                    <div className="flex items-center justify-between gap-1">
                        <div className="inline">
                            <span className="mr-1 font-bold text-xl">{item.name}</span>
                            <span className="text-gray-400 text-sm">
                                has died at <span className="text-gray-300">{item.pod}</span> as{" "}
                                <span className="text-gray-300">{item.job}</span>
                            </span>
                        </div>
                        {item.last_words && (
                            <span className="text-gray-400 text-sm">&quot;{item.last_words}&quot;</span>
                        )}
                    </div>
                    <div className="w-full mt-2 flex justify-between">
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href={`/rounds/${item.round_id}`}
                                className="border border-red-400 text-red-400 hover:bg-red-400 hover:text-black px-2 py-1 rounded-sm text-xs transition-colors"
                            >
                                Round {item.round_id}
                            </Link>
                            {item.suicide && (
                                <div className="border border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-black px-2 py-1 rounded-sm text-xs">
                                    İntihar
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-2 [&>span]:text-sm">
                            <span title="Brute" className="text-red-500">
                                {item.bruteloss}
                            </span>
                            <span title="Burn" className="text-orange-500">
                                {item.fireloss}
                            </span>
                            <span title="Oxygen" className="text-blue-500">
                                {item.oxyloss}
                            </span>
                            <span title="Toxin" className="text-green-500">
                                {item.toxloss}
                            </span>
                        </div>
                    </div>
                </div>
            </li>
        );
    }

    if ("sender" in item) {
        return (
            <li className="p-4 mb-4 bg-gray-600/10 text-white rounded-sm">
                <div className="w-full flex flex-col">
                    <div className="flex items-center justify-between gap-1">
                        <div className="inline">
                            <span className="mr-1 font-bold text-xl">{item.recipient}</span>
                            <span className="text-gray-400 text-sm">
                                {item.fine ? "fined" : "ticketed"} by{" "}
                                <span className="text-gray-300">{item.sender}</span>{" "}
                                {!!item.fine && (
                                    <>
                                        for <span className="text-gray-300">{item.fine}cr</span>
                                    </>
                                )}
                            </span>
                        </div>
                        <span className="text-gray-400 text-sm">{item.crime}</span>
                    </div>
                    {!!item.crime_desc && (
                        <div className="w-full mt-2 flex">
                            <div className="flex flex-wrap text-sm text-gray-100">{item.crime_desc}</div>
                        </div>
                    )}
                    <div className="w-full mt-2 flex">
                        <div className="flex flex-wrap">
                            <Link
                                href={`/rounds/${item.round_id}`}
                                className="border border-red-400 text-red-400 hover:bg-red-400 hover:text-black px-2 py-1 rounded-sm text-xs transition-colors"
                            >
                                Round {item.round_id}
                            </Link>
                        </div>
                    </div>
                </div>
            </li>
        );
    }

    return null;
}
