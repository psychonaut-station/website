import { type NextRequest, NextResponse } from "next/server";
import * as z from "zod";

import { buildUrl } from "@/app/lib/data";
import { get } from "@/app/lib/headers";

const endpoint = `${process.env.API_URL}/v2/rounds`;

const QuerySchema = z.object({
    fetch_size: z.string().refine(
        (val) => {
            const num = Number(val);
            return !Number.isNaN(num) && num >= 1 && num <= 80;
        },
        {
            message: "fetch_size must be a number between 1 and 80",
        }
    ),
    page: z.string().refine(
        (val) => {
            const num = Number(val);
            return !Number.isNaN(num) && num >= 1;
        },
        {
            message: "page must be a number greater than or equal to 1",
        }
    ),
    round_id: z
        .string()
        .optional()
        .refine(
            (val) => {
                if (val === undefined) return true;
                const num = Number(val);
                return !Number.isNaN(num) && num >= 1;
            },
            {
                message: "round_id must be a number greater than or equal to 1",
            }
        ),
});

export async function GET(request: NextRequest) {
    const { success, data } = QuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));

    if (!success) {
        return new NextResponse("Bad Request", { status: 400 });
    }

    const { fetch_size, page, round_id } = data;

    try {
        const response = await get(buildUrl(endpoint, { fetch_size, page, round_id }), 3_600);

        if (!response.ok) {
            throw new Error("Failed to fetch");
        }

        return NextResponse.json(await response.json());
    } catch {
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
