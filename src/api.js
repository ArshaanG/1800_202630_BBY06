const apiOrigin = import.meta.env.DEV
    ? ""
    : (import.meta.env.VITE_API_ORIGIN ?? "").replace(/\/+$/, "");

export function apiUrl(path) {
    return `${apiOrigin}${path}`;
}