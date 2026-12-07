import type { MetadataRoute } from "next";
import { connection } from "next/server";

export default async function robots(): Promise<MetadataRoute.Robots> {
    // render per request so PRODUCTION_URL is read at runtime, not baked in at build time
    await connection();

    const url = (process.env.PRODUCTION_URL || "https://ss13.tr").replace(/\/+$/, "");

    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: "/api",
        },
        sitemap: `${url}/sitemap.xml`,
        host: url,
    };
}
