import type { MetadataRoute } from "next";
import { connection } from "next/server";

const routes = ["", "/players", "/rounds", "/statistics"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // render per request so PRODUCTION_URL is read at runtime, not baked in at build time
    await connection();

    const url = (process.env.PRODUCTION_URL || "https://ss13.tr").replace(/\/+$/, "");

    return routes.map((route) => ({
        url: `${url}${route}`,
        changeFrequency: "hourly",
    }));
}
