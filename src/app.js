import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap";
import "/src/styles/dark-mode.css";
import { onAuthReady } from "/src/authentication.js";
//--------------------------------------------------------------
// If you have custom global styles, import them as well:
//--------------------------------------------------------------
import "/src/styles/style.css";
import "/src/components/site-navbar.js";
//--------------------------------------------------------------
// Custom global JS code (shared with all pages)can go here.
//--------------------------------------------------------------
const publicPaths = new Set(["/", "/index.html", "/login.html"]);
if (!publicPaths.has(window.location.pathname)) {
  onAuthReady((user) => {
    if (!user) {
      window.location.replace("/index.html");
      return;
    }
  });
}
// This is an example function. Replace it with your own logic.
function sayHello() {
  // TODO: implement your logic here
}
document.addEventListener("DOMContentLoaded", sayHello);


export function applyDarkMode() {
    const enabled = localStorage.getItem("darkMode") === "true";

    document.documentElement.classList.toggle("dark-mode", enabled);
}


