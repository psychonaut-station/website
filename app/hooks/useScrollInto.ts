import { useEffect, useRef } from "react";

export function useScrollInto(id: string, trigger: unknown) {
    const last = useRef(false);

    useEffect(() => {
        if (trigger) {
            if (last.current !== false) {
                scrollIntoView(id);
            }
            last.current = true;
        }
    }, [id, trigger]);
}

export function useScrollIntoOnce(id: string, trigger: unknown) {
    const scrolledTo = useRef<string | null>(null);

    useEffect(() => {
        if (scrolledTo.current !== id && trigger) {
            scrollIntoView(id);
            scrolledTo.current = id;
        }
    }, [id, trigger]);
}

export function scrollIntoView(id: string) {
    setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({
            block: "end",
            inline: "nearest",
            behavior: "smooth",
        });
    }, 1);
}
