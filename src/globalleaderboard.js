import "bootstrap-icons/font/bootstrap-icons.css";

import { db, auth } from "./firebaseConfig.js";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";

// Retrieve the ten highest-scoring players in descending score order.
const q = query(collection(db, "scores"), orderBy("totalScore", "desc"), limit(10));

// Update the leaderboard whenever the Firestore query results change.
onSnapshot(q, (snap) => {
    const list = document.getElementById("leaderboard-list");
    const status = document.getElementById("leaderboard-status");

    list.innerHTML = "";

    if (snap.empty) {
        status.textContent = "No scores yet. Play a quiz!";
        return;
    }

    status.textContent = "";

    let rank = 0;

    snap.forEach((d) => {
        const p = d.data();
        const li = document.createElement("li");
        li.className = "list-group-item d-flex align-items-center gap-3 py-3";

        // Highlight the highest-scoring player.
        if (rank === 0) li.classList.add("list-group-item-warning");
        rank++;

        const nameWrap = document.createElement("div");
        nameWrap.className = "flex-grow-1";

        // Identify the currently authenticated user in the leaderboard.
        const name = document.createElement("strong");
        name.textContent = (p.name || "Guest") + (d.id === auth.currentUser?.uid ? " (You)" : "");
        nameWrap.appendChild(name);

        // Display the player's total number of completed games.
        const games = document.createElement("span");
        games.className = "text-body-secondary small ms-2";
        games.textContent = `${p.gamesPlayed || 0} games`;
        nameWrap.appendChild(games);

        // Display the player's cumulative score.
        const score = document.createElement("span");
        score.className = "badge text-bg-primary rounded-pill";
        score.textContent = `${p.totalScore || 0} pts`;

        li.append(nameWrap, score);
        list.appendChild(li);
    });
});