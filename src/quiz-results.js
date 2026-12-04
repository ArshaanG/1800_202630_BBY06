import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";

import { db } from "./firebaseConfig.js";
import {
    doc,
    onSnapshot,
    collection,
    getDocs,
    writeBatch
} from "firebase/firestore";

// Room and player identifiers.
const roomCode = new URLSearchParams(window.location.search).get("roomCode");
const myId = sessionStorage.getItem("playerId");

// Results page state.
let isHost = false;
let resultsDisplayed = false;
let unsubscribe = null;

// Results interface elements.
const list = document.getElementById("results-list");
const status = document.getElementById("results-status");
const actions = document.getElementById("results-actions");
const returnButton = document.getElementById("return-button");

/**
 * Deletes the current room and its chat messages from Firestore.
 * Uses a batch to commit all deletions together.
 *
 * @returns {Promise<void>}
 * @throws {Error} If retrieving messages or committing the batch fails.
 */
async function deleteRoom() {
    const roomRef = doc(db, "rooms", roomCode);
    const messages = await getDocs(
        collection(roomRef, "messages")
    );

    const batch = writeBatch(db);

    // Deleting a room document does not automatically delete its subcollections.
    messages.forEach((message) => {
        batch.delete(message.ref);
    });

    batch.delete(roomRef);
    await batch.commit();
}

// Validate the room code before creating a Firestore listener.
if (!roomCode) {
    status.textContent = "No room code was provided.";
    list.hidden = true;
    actions.hidden = false;
} else {
    // Listen for player completion, score updates, and room deletion.
    unsubscribe = onSnapshot(doc(db, "rooms", roomCode), (snap) => {
        if (!snap.exists()) {
            // Preserve previously displayed results if the host deletes the room.
            if (!resultsDisplayed) {
                status.textContent = "This room is gone.";
                list.hidden = true;
            }

            actions.hidden = false;
            return;
        }

        const data = snap.data();
        isHost = data.hostId === myId;

        const total = data.quiz?.questions?.length || 0;
        const players = Object.entries(data.players || {});

        // Prevent ranking an empty player list.
        if (players.length === 0) {
            status.textContent = "There are no players in this room.";
            list.hidden = true;
            actions.hidden = false;
            return;
        }

        const finishedCount = players.filter(([, p]) => p.finished).length;

        // Keep results hidden until every remaining player has finished.
        if (finishedCount < players.length) {
            status.textContent =
                `Waiting for everyone to finish... (${finishedCount}/${players.length})`;

            list.hidden = true;
            actions.hidden = true;
            return;
        }

        // Rank players by score in descending order.
        players.sort(([, a], [, b]) => (b.score || 0) - (a.score || 0));

        status.textContent = `${players[0][1].name || "N/A"} wins the race!`;
        list.innerHTML = "";

        // Build a results entry for each ranked player.
        players.forEach(([id, p], i) => {
            const li = document.createElement("li");
            li.className = "list-group-item d-flex align-items-center gap-3 py-3";

            if (i === 0) {
                li.classList.add("list-group-item-warning");
            }

            const nameWrap = document.createElement("div");
            nameWrap.className = "flex-grow-1";

            const name = document.createElement("strong");
            name.textContent = (p.name || "Guest") + (id === myId ? " (You)" : "");
            nameWrap.appendChild(name);

            // Highlight the first-ranked player.
            if (i === 0) {
                const badge = document.createElement("span");
                badge.className = "badge text-bg-dark ms-2";
                badge.textContent = "Winner";
                nameWrap.appendChild(badge);
            }

            const score = document.createElement("span");
            score.className = "badge text-bg-primary rounded-pill";
            score.textContent = total
                ? `${p.score || 0} / ${total}`
                : `${p.score || 0} pts`;

            li.append(nameWrap, score);
            list.appendChild(li);
        });

        list.hidden = false;
        actions.hidden = false;
        resultsDisplayed = true;
    });
}

// Return to the main page and delete the completed room if the player is its host.
returnButton.addEventListener("click", async (event) => {
    event.preventDefault();

    // Prevent overlapping return or room deletion requests.
    if (returnButton.disabled) return;

    returnButton.disabled = true;

    try {
        if (isHost && resultsDisplayed) {
            await deleteRoom();
        }

        window.location.href = "/main.html";
    } catch (err) {
        console.error("Failed to delete room:", err);
        alert("Could not close the room. Please try again.");

        // Allow another attempt if room deletion fails.
        returnButton.disabled = false;
    }
});

// Remove the Firestore listener when leaving the results page.
window.addEventListener("beforeunload", () => {
    if (unsubscribe) {
        unsubscribe();
    }
});