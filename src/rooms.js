import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap";

import "bootstrap-icons/font/bootstrap-icons.css";
import "./styles/style.css";

import { onAuthReady } from "/src/authentication.js";

import { auth, db } from "./firebaseConfig.js";
import {
    doc, getDoc, setDoc, updateDoc, deleteDoc,
    onSnapshot, deleteField, serverTimestamp, runTransaction, Timestamp
} from "firebase/firestore";

// Lobby state and the active Firestore listener.
let currentCode = null;
let unsubscribe = null;
let isReady = false;
const MAX_PLAYERS = 8;

// Preserve the player identifier across pages within the browser session.
let playerId = sessionStorage.getItem("playerId");
if (!playerId) {
    playerId = crypto.randomUUID();
    sessionStorage.setItem("playerId", playerId);
}

/**
 * Returns the display name derived from the authenticated user's email.
 * @returns {string} The display name, or Guest if no email is available.
 */
function getName() {
    const email = auth.currentUser?.email;
    return email ? email.split("@")[0] : "Guest";
}

/**
 * Generates a six-character room code and checks that it is not already in use.
 * @returns {Promise<string>} An available room code.
 */
async function generateRoomCode() {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ123456789";
    while (true) {
        let code = "";
        for (let i = 0; i < 6; i++) {
            code += letters.charAt(Math.floor(Math.random() * letters.length));
        }
        const snap = await getDoc(doc(db, "rooms", code));
        if (!snap.exists()) return code;
    }
}

/**
 * Displays the lobby and hides the home and join screens.
 */
function showLobby() {
    document.getElementById("home-screen").classList.add("d-none");
    document.getElementById("join-room-screen").classList.add("d-none");
    document.getElementById("lobby-screen").classList.remove("d-none");
}

/**
 * Displays the home screen and hides the lobby and join screens.
 */
function showHome() {
    document.getElementById("lobby-screen").classList.add("d-none");
    document.getElementById("join-room-screen").classList.add("d-none");
    document.getElementById("home-screen").classList.remove("d-none");
}

/**
 * Displays the room code entry screen.
 */
function showJoin() {
    document.getElementById("home-screen").classList.add("d-none");
    document.getElementById("join-room-screen").classList.remove("d-none");
}

/**
 * Subscribes to room updates and synchronizes the lobby UI with Firestore.
 * @param {string} code - The room code to listen to.
 */
function updatePlayerList(code) {
    unsubscribe = onSnapshot(doc(db, "rooms", code), (snap) => {
        if (!snap.exists()) {
            leaveRoom();
            return;
        }

        const data = snap.data();

        if (data.started) {
            window.location.href = `/template.html?roomCode=${encodeURIComponent(code)}`;
            return;
        }

        // Only the host can start once everyone is ready and a quiz exists.
        const allReady = Object.values(data.players || {}).every(p => p.ready);
        const quizReady = Boolean(data.quiz?.questions?.length);

        document.getElementById("gen-quiz-button").hidden =
            data.hostId !== playerId || quizReady;

        document.getElementById("start-quiz-button").disabled =
            playerId !== data.hostId || !allReady || !quizReady;

        const list = document.getElementById("player-list");
        list.innerHTML = "";

        // Display the host first, followed by the remaining players.
        Object.entries(data.players || {})
            .sort(([idA], [idB]) => (idB === data.hostId) - (idA === data.hostId))
            .forEach(([id, player]) => {
                const li = document.createElement("li");
                let text = player?.name || "Guest";

                if (id === playerId) text += " (You)";
                if (id === data.hostId) text += " (👑)";
                if (player?.ready) text += " (Ready)";

                li.textContent = text;
                list.appendChild(li);
            });

        isReady = !!data.players?.[playerId]?.ready;
        document.getElementById("ready-button").textContent =
            isReady ? "Mark as Not Ready" : "Ready";
    });
}

/**
 * Creates a room with the current player as host and opens its lobby.
 * Loads a saved quiz if one was selected before room creation.
 */
async function createRoom() {
    currentCode = await generateRoomCode();
    sessionStorage.setItem("currentRoomCode", currentCode);

    // Retrieve the saved quiz selected on the main page, if any.
    let quiz = null;
    const pendingId = sessionStorage.getItem("pendingQuizId");

    if (pendingId && auth.currentUser) {
        const qSnap = await getDoc(
            doc(db, "users", auth.currentUser.uid, "quizzes", pendingId)
        );

        if (qSnap.exists()) quiz = qSnap.data().quiz;
        sessionStorage.removeItem("pendingQuizId");
    }

    await setDoc(doc(db, "rooms", currentCode), {
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + 3 * 60 * 60 * 1000),
        hostId: playerId,
        players: { [playerId]: { name: getName(), ready: false } },

        // Include the quiz field only when a saved quiz was loaded.
        ...(quiz && { quiz })
    });

    document.getElementById("room-code").textContent = currentCode;
    updatePlayerList(currentCode);
    showLobby();
}

/**
 * Restores lobby access using the room code in the URL
 * if the player is a member.
 */
async function restoreRoom() {
    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get("roomCode");

    if (!roomCode) return;

    try {
        const snap = await getDoc(doc(db, "rooms", roomCode));

        if (!snap.exists()) {
            alert("Room no longer exists.");
            return;
        }

        const data = snap.data();

        if (!data.players?.[playerId]) {
            alert("You are not a member of this room.");
            return;
        }

        currentCode = roomCode;
        sessionStorage.setItem("currentRoomCode", currentCode);

        document.getElementById("room-code").textContent = currentCode;

        updatePlayerList(currentCode);
        showLobby();

    } catch (error) {
        console.error("Could not restore room:", error);
    }
}

/**
 * Starts the quiz after verifying host ownership, player readiness,
 * and quiz availability.
 * Initializes player scores and completion states in the same transaction.
 */
async function startQuiz() {
    if (!currentCode) return;

    const button = document.getElementById("start-quiz-button");
    button.disabled = true;

    try {
        const ref = doc(db, "rooms", currentCode);

        // Use a transaction to handle concurrent changes to the room.
        await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(ref);

            if (!snap.exists()) {
                throw new Error("Room no longer exists.");
            }

            const data = snap.data();

            if (data.hostId !== playerId) {
                throw new Error("Only the host can start the quiz.");
            }

            if (data.started) return;

            const allReady = Object.values(data.players || {})
                .every(p => p.ready);

            if (!allReady) {
                throw new Error("All players must be ready.");
            }

            if (!data.quiz?.questions?.length) {
                throw new Error("Generate a quiz first.");
            }

            const updates = {
                started: true
            };

            // Initialize each player's score and completion status.
            for (const id of Object.keys(data.players || {})) {
                updates[`players.${id}.score`] = 0;
                updates[`players.${id}.finished`] = false;
            }

            transaction.update(ref, updates);
        });

    } catch (err) {
        console.error("Failed to start quiz", err);
        alert(err.message);
        button.disabled = false;
    }
}

/**
 * Validates the entered room code and adds the current player
 * to an available room.
 */
async function joinRoom() {
    const roomCode = document.getElementById("room-code-input")
        .value.trim().toUpperCase();

    if (roomCode.length !== 6 || !/^[A-Z0-9]+$/.test(roomCode)) {
        alert("Invalid room code. Please enter a valid 6-character code.");
        return;
    }

    const ref = doc(db, "rooms", roomCode);

    try {
        // Prevent simultaneous joins from exceeding the player limit.
        await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(ref);

            if (!snap.exists()) throw new Error("Room not found.");

            const data = snap.data();
            const players = data.players || {};

            if (players[playerId]) return;
            if (data.started) throw new Error("Quiz has already started.");

            if (Object.keys(players).length >= MAX_PLAYERS) {
                throw new Error("Room is full.");
            }

            transaction.update(ref, {
                [`players.${playerId}`]: {
                    name: getName(),
                    ready: false
                }
            });
        });

    } catch (err) {
        return alert(err.message);
    }

    currentCode = roomCode;
    document.getElementById("room-code").textContent = currentCode;
    updatePlayerList(currentCode);
    showLobby();
}

/**
 * Removes the current player, stops the room listener,
 * and returns to the home screen.
 * Deletes the room document if no players remain.
 */
async function leaveRoom() {
    sessionStorage.removeItem("currentRoomCode");

    // Stop receiving room updates before removing the player.
    if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
    }

    if (currentCode) {
        const ref = doc(db, "rooms", currentCode);
        currentCode = null;
        isReady = false;

        try {
            await updateDoc(ref, {
                [`players.${playerId}`]: deleteField()
            });

            const snap = await getDoc(ref);

            if (snap.exists() && Object.keys(snap.data().players || {}).length === 0) {
                await deleteDoc(ref);
            }

        } catch (err) {
            console.error("leave failed", err);
        }
    }

    showHome();
}

/**
 * Toggles the current player's readiness in Firestore.
 */
async function toggleReady() {
    if (!currentCode) return;

    await updateDoc(doc(db, "rooms", currentCode), {
        [`players.${playerId}.ready`]: !isReady
    });
}

/**
 * Copies the displayed room code to the clipboard.
 */
function copyCode() {
    navigator.clipboard.writeText(
        document.getElementById("room-code").textContent
    );
}

// Automatically capitalize room code input.
document.getElementById("room-code-input").addEventListener("input", (e) => {
    e.target.value = e.target.value.toUpperCase();
});

// Lobby button event listeners.
document.getElementById("create-room-button").addEventListener("click", createRoom);
document.getElementById("leave-room-button").addEventListener("click", leaveRoom);
document.getElementById("copy-code-button").addEventListener("click", copyCode);
document.getElementById("join-room-button").addEventListener("click", showJoin);
document.getElementById("join-room-submit").addEventListener("click", joinRoom);
document.getElementById("join-back-button").addEventListener("click", showHome);
document.getElementById("ready-button").addEventListener("click", toggleReady);
document.getElementById("start-quiz-button").addEventListener("click", startQuiz);

// Verify host ownership before navigating to quiz generation.
document.getElementById("gen-quiz-button").addEventListener("click", async () => {
    if (!currentCode) return;

    try {
        const snapshot = await getDoc(doc(db, "rooms", currentCode));

        if (!snapshot.exists() || snapshot.data().hostId !== playerId) {
            alert("Only the host can generate a quiz.");
            return;
        }

        sessionStorage.setItem("currentRoomCode", currentCode);
        window.location.href = `/gen-settings.html?roomCode=${encodeURIComponent(currentCode)}`;

    } catch (error) {
        console.error(error);
        alert("Could not check room ownership.");
    }
});

// Wait for authentication before restoring or creating a room.
onAuthReady(async (user) => {
    if (!user) return;

    const params = new URLSearchParams(window.location.search);

    if (params.has("roomCode")) {
        await restoreRoom();
    } else if (sessionStorage.getItem("pendingQuizId")) {
        try {
            await createRoom();
        } catch (err) {
            console.error("Failed to create room:", err);
            alert("Could not create room.");
        }
    }
});