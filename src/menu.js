import "bootstrap-icons/font/bootstrap-icons.css";

import { logoutUser } from "/src/authentication.js";

// Logout button reference.
const logoutBtn = document.getElementById("logoutBtn");

// Sign out the current user and redirect to the login page.
logoutBtn.addEventListener("click", async function () {
    try {
        await logoutUser();

        window.location.href = "/login.html";
    } catch (error) {
        console.error("Logout error:", error);
        alert("Unable to log out. Please try again.");
    }
});