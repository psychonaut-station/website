import sanitizeHtml from "sanitize-html";

// game logs carry player written text, so only keep the markup the game itself produces
export function sanitizeGameHtml(html: string) {
    return sanitizeHtml(html, {
        allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "font"],
        allowedAttributes: {
            "*": ["class", "style", "title"],
            a: ["href", "name", "target"],
            img: ["src", "alt", "width", "height"],
            font: ["color", "size", "face"],
        },
        allowedSchemesByTag: { img: ["data", "http", "https"] },
    });
}
