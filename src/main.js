import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap';
import 'bootstrap-icons/font/bootstrap-icons.css';

// Import the file that has the authentication helper function we want to use.
// The function we want to use is called "onAuthReady" which returns the login state
import { onAuthReady } from "/src/authentication.js";
import { db } from "./firebaseConfig.js";
import { collection, getDocs, query, orderBy, doc, deleteDoc } from "firebase/firestore";

function showName() {
    // Pass a CALLBACK function to run when Firebase finishes checking login status
    onAuthReady(function (user) {  // Firebase passes the user object (or null)
        if (user) {
            // User is logged in
            const name = user.displayName || user.email;  // Use email if name is missing
            const nameElement = document.getElementById("name-goes-here");
            if (nameElement) nameElement.textContent = name + "!";
        } else {
            console.log("User is not logged in.");
        }
    });
}
// document.addEventListener('DOMContentLoaded', sayHello);
showName()

// list the user's saved quizzes
onAuthReady(async (user) => {
    const list = document.getElementById("saved-quizzes");
    if (!user || !list) return;

    try {
        const snap = await getDocs(
            query(collection(db, "users", user.uid, "quizzes"), orderBy("createdAt", "desc"))
        );

        if (snap.empty) {
            list.innerHTML = '<li class="list-group-item text-body-secondary">No saved quizzes yet.</li>';
            return;
        }

        snap.forEach((d) => {
            const li = document.createElement("li");
            li.className = "list-group-item list-group-item-action";
            li.style.cursor = "pointer";
            li.textContent = `${d.data().title} (${d.data().quiz?.questions?.length || 0} questions)`;
            li.addEventListener("click", () => {
                sessionStorage.setItem("pendingQuizId", d.id);
                window.location.href = "/rooms.html";
            });
            // Create a delete button for the saved quiz
            const deleteButton = document.createElement("button");
            deleteButton.className = "btn btn-outline-danger btn-sm";
            deleteButton.innerHTML = '<i class="bi bi-trash"></i>';
            deleteButton.title = "Delete quiz";
            deleteButton.setAttribute("aria-label", "Delete quiz");
            deleteButton.type = "button";
            // Position the button on the right side
            li.classList.add("d-flex", "justify-content-between", "align-items-center");

            // Delete the quiz when the button is clicked
            deleteButton.addEventListener("click", async (event) => {
                event.stopPropagation();

                if (!confirm("Are you sure you want to delete this quiz?")) {
                    return;
                }

                try {
                    await deleteDoc(doc(db, "users", user.uid, "quizzes", d.id));
                    li.remove();

                    if (list.children.length === 0) {
                        list.innerHTML = '<li class="list-group-item text-body-secondary">No saved quizzes yet.</li>';
                    }
                } catch (err) {
                    console.error("Failed to delete quiz:", err);
                    alert("Could not delete quiz.");
                }
            });

            li.appendChild(deleteButton);
            list.appendChild(li);
        });
    } catch (err) {
        console.error("Couldn't load saved quizzes", err);
        list.innerHTML = '<li class="list-group-item text-body-secondary">Couldn\'t load saved quizzes.</li>';
    }
});
