import type { Metadata } from "next";

import ErrorMessage from "@/app/ui/error";

export const metadata: Metadata = {
    title: "404",
};

export default function NotFound() {
    return <ErrorMessage message="This page could not be found." status={404} />;
}
