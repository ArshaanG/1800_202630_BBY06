import "bootstrap-icons/font/bootstrap-icons.css";
import { applyDarkMode } from "/src/app.js";

// Settings interface elements.
const darkModeToggle = document.getElementById("darkModeToggle");
const settingsMessage = document.getElementById("settingsMessage");

if (darkModeToggle) {
    // Restore the saved appearance preference.
    darkModeToggle.checked = localStorage.getItem("darkMode") === "true";

    // Save and immediately apply changes to the appearance preference.
    darkModeToggle.addEventListener("change", function () {
        localStorage.setItem("darkMode", darkModeToggle.checked);

        document.body.classList.add("theme-transition");
        applyDarkMode();

        settingsMessage.textContent = "Appearance preference saved.";
    });
}