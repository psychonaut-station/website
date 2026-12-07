"use server";

const apiKey = process.env.API_KEY;

if (!apiKey) {
    throw new Error("API_KEY is not defined");
}

const headers = { "X-API-KEY": apiKey } as const;

export const get = async (url: string, revalidate?: number) => await fetch(url, { headers, next: { revalidate } });
export const post = async (url: string, body?: unknown) =>
    await fetch(url, {
        method: "POST",
        headers: {
            ...headers,
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
export const head = async (url: string, revalidate?: number) =>
    await fetch(url, { method: "HEAD", headers, next: { revalidate } });
