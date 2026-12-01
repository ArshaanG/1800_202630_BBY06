
import { onAuthReady } from "/src/authentication.js";

class SiteNavbar extends HTMLElement {

    constructor() {
        super();
        this.renderNavbar();
        this.renderAuthControls();
    }

    renderNavbar() {
    this.innerHTML = `
        <nav class="navbar navbar-dark"
             style="background-color: #000000;">

            <div class="container-fluid">

                <a class="navbar-brand" href="/">
                    <img src="/images/quizrace.jpeg"
                         alt="Quiz-Race Logo"
                         height="36">
                    Quiz-Race
                </a>

                <div id="authControls"
                     class="d-flex align-items-center gap-2">
                </div>

            </div>
        </nav>
    `;
}

    renderAuthControls() {

        const authControls = this.querySelector("#authControls");

        onAuthReady(function (user) {

            if (user) {

                // No logout button in the navbar
                authControls.innerHTML = "";

            } else {

                // Show login button if user is signed out
                authControls.innerHTML = `
                    <a class="btn btn-outline-light"
                       href="/login.html">
                        Log in
                    </a>
                `;
            }

        });
    }
}

customElements.define("site-navbar", SiteNavbar);
