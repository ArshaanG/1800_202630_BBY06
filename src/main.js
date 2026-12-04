import "bootstrap-icons/font/bootstrap-icons.css";

import { onAuthReady } from "/src/authentication.js";
import { db } from "./firebaseConfig.js";
import { collection, getDocs, query, orderBy, doc, deleteDoc } from "firebase/firestore";

/**
 * Displays the authenticated user's name in the page greeting.
 * Falls back to their email if no display name is available.
 */
function showName() {
    onAuthReady(function (user) {
        if (user) {
            const name = user.displayName || user.email;
            const nameElement = document.getElementById("name-goes-here");

            if (nameElement) nameElement.textContent = name + "!";
        } else {
            console.log("User is not logged in.");
        }
    });
}

showName();

// Retrieve and display the authenticated user's saved quizzes.
onAuthReady(async (user) => {
    const list = document.getElementById("saved-quizzes");

    if (!user || !list) return;

    try {
        // Retrieve saved quizzes in reverse chronological order.
        const snap = await getDocs(
            query(collection(db, "users", user.uid, "quizzes"), orderBy("createdAt", "desc"))
        );

        if (snap.empty) {
            list.innerHTML = '<li class="list-group-item text-body-secondary">No saved quizzes yet.</li>';
            return;
        }

        // Create a selectable list entry for each saved quiz.
        snap.forEach((d) => {
            const li = document.createElement("li");
            li.className = "list-group-item list-group-item-action";
            li.style.cursor = "pointer";
            li.textContent = `${d.data().title} (${d.data().quiz?.questions?.length || 0} questions)`;

            // Store the selected quiz ID so rooms.js can create a room with it.
            li.addEventListener("click", () => {
                sessionStorage.setItem("pendingQuizId", d.id);
                window.location.href = "/rooms.html";
            });

            // Create an accessible delete button for the saved quiz.
            const deleteButton = document.createElement("button");
            deleteButton.className = "btn btn-outline-danger btn-sm";
            deleteButton.innerHTML = '<i class="bi bi-trash"></i>';
            deleteButton.title = "Delete quiz";
            deleteButton.setAttribute("aria-label", "Delete quiz");
            deleteButton.type = "button";

            // Position the delete button on the right side of the entry.
            li.classList.add("d-flex", "justify-content-between", "align-items-center");

            // Delete the selected quiz after receiving user confirmation.
            deleteButton.addEventListener("click", async (event) => {
                // Prevent deletion clicks from also opening the quiz.
                event.stopPropagation();

                if (!confirm("Are you sure you want to delete this quiz?")) {
                    return;
                }

                try {
                    await deleteDoc(doc(db, "users", user.uid, "quizzes", d.id));

                    // Remove the list entry after successful Firestore deletion.
                    li.remove();

                    // Restore the empty list message if no quizzes remain.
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