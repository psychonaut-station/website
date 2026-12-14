import "server-only";

const apiKey = process.env.API_KEY;

if (!apiKey) {
    throw new Error("API_KEY is not defined");
}

const apiUrl = process.env.API_URL?.replace(/\/+$/, "");

const apiHeaders = { "X-API-KEY": apiKey } as const;

function checkApiUrl(url: string) {
    if (!apiUrl || !url.startsWith(`${apiUrl}/`)) {
        throw new Error(`Refusing to send the API key outside API_URL: ${url}`);
    }
}

export const get = async (url: string, revalidate?: number) => {
    checkApiUrl(url);
    return await fetch(url, { headers: apiHeaders, next: { revalidate } });
};

export const post = async (url: string, body?: unknown) => {
    checkApiUrl(url);
    return await fetch(url, {
        method: "POST",
        headers: {
            ...apiHeaders,
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

export const head = async (url: string, revalidate?: number) => {
    checkApiUrl(url);
    return await fetch(url, { method: "HEAD", headers: apiHeaders, next: { revalidate } });
};

const internalUrl = process.env.INTERNAL_URL;

const proxiedOrigins = new Set(
    [process.env.PRODUCTION_URL, process.env.CDN_URL]
        .filter((url): url is string => !!url)
        .map((url) => new URL(url).origin)
);

function route(url: string): { url: string; headers: Record<string, string> } {
    const target = new URL(url);

    if (!internalUrl || !proxiedOrigins.has(target.origin)) {
        return { url, headers: {} };
    }

    const internal = new URL(internalUrl);
    internal.pathname = target.pathname;
    internal.search = target.search;

    return { url: internal.toString(), headers: { Host: target.host } };
}

async function fetchPublic(url: string, method: "GET" | "HEAD", revalidate?: number) {
    const routed = route(url);
    return await fetch(routed.url, { method, headers: routed.headers, redirect: "manual", next: { revalidate } });
}

export const getPublic = async (url: string, revalidate?: number) => await fetchPublic(url, "GET", revalidate);
export const headPublic = async (url: string, revalidate?: number) => await fetchPublic(url, "HEAD", revalidate);
