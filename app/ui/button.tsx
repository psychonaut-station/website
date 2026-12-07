import clsx from "clsx/lite";
import type { MouseEventHandler } from "react";

type ButtonProps = {
    children: React.ReactNode;
    className?: string;
    active?: boolean;
    onClick?: MouseEventHandler<HTMLButtonElement>;
    disabled?: boolean;
};

// renders a div when there is no onClick, since it is also used as the look of links and summaries
export default function Button({ children, className, active, onClick, disabled }: ButtonProps) {
    const classes = clsx(
        "transition-colors border border-white/10 px-3 py-2 rounded-sm",
        (active && "bg-white/15 hover:bg-white/20") ||
            (!disabled && "bg-white/5 hover:bg-white/10") ||
            "bg-white/5 text-gray-400",
        (disabled && "cursor-not-allowed") || (onClick && "cursor-pointer"),
        className
    );

    if (onClick) {
        return (
            <button type="button" className={classes} onClick={onClick} disabled={disabled}>
                {children}
            </button>
        );
    }

    return (
        <div className={classes} aria-disabled={disabled}>
            {children}
        </div>
    );
}
