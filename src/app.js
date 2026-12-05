import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap";
import "/src/styles/dark-mode.css";
import { onAuthReady } from "/src/authentication.js";
import "/src/styles/style.css";
import "/src/components/site-navbar.js";

// Pages accessible without authentication.
const publicPaths = new Set(["/", "/index.html", "/login.html"]);

// Redirect unauthenticated users away from protected pages.
// Database access is separately enforced by Firestore security rules.
if (!publicPaths.has(window.location.pathname)) {
    onAuthReady((user) => {
        if (!user) {
            window.location.replace("/index.html");
            return;
        }
    });
}

/**
 * Applies the saved appearance preference to the root HTML element.
 * Called when the user changes their theme preference.
 *
 * Initial theme application is handled by inline HTML scripts
 * to prevent a visible theme flash during page loading.
 */
export function applyDarkMode() {
    const enabled = localStorage.getItem("darkMode") === "true";

    document.documentElement.classList.toggle("dark-mode", enabled);
}