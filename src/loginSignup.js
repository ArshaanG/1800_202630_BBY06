// -------------------------------------------------------------
// src/loginSignup.js
// -------------------------------------------------------------
// Part of the COMP1800 Projects 1 Course (BCIT).
// Starter code provided for students to use and adapt.
// Manages the login/signup form behaviour and redirects.
// -------------------------------------------------------------

import {
    loginUser,
    signupUser,
    authErrorMessage,
} from "./authentication.js";

/**
 * Initializes the authentication interface, including form switching,
 * input validation, error messages, and authentication requests.
 */
function initAuthUI() {
    // DOM elements and redirect destination.
    const alertEl = document.getElementById("authAlert");
    const loginView = document.getElementById("loginView");
    const signupView = document.getElementById("signupView");
    const toSignupBtn = document.getElementById("toSignup");
    const toLoginBtn = document.getElementById("toLogin");
    const loginForm = document.getElementById("loginForm");
    const signupForm = document.getElementById("signupForm");
    const redirectUrl = "main.html";

    // --- Helper Functions ---

    /**
     * Controls an element's visibility using Bootstrap's d-none class.
     *
     * @param {HTMLElement} el - Element to show or hide.
     * @param {boolean} visible - Whether the element should be visible.
     */
    function setVisible(el, visible) {
        el.classList.toggle("d-none", !visible);
    }

    let errorTimeout;

    /**
     * Displays an error message and automatically hides it after five seconds.
     * Cancels any previous error timeout before starting a new one.
     *
     * @param {string} msg - Error message to display.
     */
    function showError(msg) {
        alertEl.textContent = msg || "";
        alertEl.classList.remove("d-none");

        clearTimeout(errorTimeout);
        errorTimeout = setTimeout(hideError, 5000);
    }

    /**
     * Hides the current error message and clears its timeout.
     */
    function hideError() {
        alertEl.classList.add("d-none");
        alertEl.textContent = "";
        clearTimeout(errorTimeout);
    }

    /**
     * Enables or disables a form's submit button.
     *
     * @param {HTMLFormElement} form - Form containing the submit button.
     * @param {boolean} disabled - Whether submission should be disabled.
     */
    function setSubmitDisabled(form, disabled) {
        const submitBtn = form?.querySelector('[type="submit"]');

        if (submitBtn) submitBtn.disabled = disabled;
    }

    // --- View Switching ---

    // Switch from login to signup and focus the first input.
    toSignupBtn?.addEventListener("click", (e) => {
        e.preventDefault();

        hideError();
        setVisible(loginView, false);
        setVisible(signupView, true);

        signupView?.querySelector("input")?.focus();
    });

    // Switch from signup to login and focus the first input.
    toLoginBtn?.addEventListener("click", (e) => {
        e.preventDefault();

        hideError();
        setVisible(signupView, false);
        setVisible(loginView, true);

        loginView?.querySelector("input")?.focus();
    });

    // --- Login Form ---

    // Validate credentials and redirect after successful authentication.
    loginForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideError();

        const email = document.querySelector("#loginEmail")?.value?.trim() ?? "";
        const password = document.querySelector("#loginPassword")?.value ?? "";

        if (!email || !password) {
            showError("Please enter your email and password.");
            return;
        }

        // Disable the submit button while authentication is pending.
        setSubmitDisabled(loginForm, true);

        try {
            await loginUser(email, password);
            location.href = redirectUrl;
        } catch (err) {
            showError(authErrorMessage(err));
            console.error(err);
        } finally {
            setSubmitDisabled(loginForm, false);
        }
    });

    // --- Signup Form ---

    // Validate registration details and redirect after account creation.
    signupForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideError();

        const name = document.querySelector("#signupName")?.value?.trim() ?? "";
        const email = document.querySelector("#signupEmail")?.value?.trim() ?? "";
        const password = document.querySelector("#signupPassword")?.value ?? "";

        if (!name || !email || !password) {
            showError("Please fill in name, email, and password.");
            return;
        }

        // Disable the submit button while account creation is pending.
        setSubmitDisabled(signupForm, true);

        try {
            await signupUser(name, email, password);
            location.href = redirectUrl;
        } catch (err) {
            showError(authErrorMessage(err));
            console.error(err);
        } finally {
            setSubmitDisabled(signupForm, false);
        }
    });
}

// Initialize the authentication interface after the DOM is loaded.
document.addEventListener("DOMContentLoaded", initAuthUI);