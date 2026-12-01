
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { applyDarkMode } from "/src/app.js";

// Get all the switches
const darkModeToggle =
    document.getElementById("darkModeToggle");

// Get the message element
const settingsMessage =
    document.getElementById("settingsMessage");

// Load saved preferences


if (darkModeToggle) {
    darkModeToggle.checked =
        localStorage.getItem("darkMode") === "true";
}


// Change appearance
if (darkModeToggle) {
    darkModeToggle.addEventListener("change", function () {
        localStorage.setItem(
            "darkMode",
            darkModeToggle.checked
        );
        document.body.classList.add("theme-transition");
        applyDarkMode();

        settingsMessage.textContent =
            "Appearance preference saved.";
    });
}
