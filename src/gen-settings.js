import "bootstrap-icons/font/bootstrap-icons.css";

import { db, auth } from "./firebaseConfig.js";
import { doc, updateDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";
import { apiUrl } from "./api.js";

// Retrieve the room code and configure navigation back to the lobby.
const params = new URLSearchParams(window.location.search);
const roomCode = params.get("roomCode");

if (roomCode) {
    document.getElementById("backToLobby").href =
        `/rooms.html?roomCode=${encodeURIComponent(roomCode)}`;
}

// Generation settings interface elements.
const difficulty = document.getElementById("size");
const courseName = document.getElementById("courseName");
const quantity = document.getElementById("quantity");
const topic = document.getElementById("objectType");

const uploadPdfButton = document.getElementById("uploadPdfButton");
const pdfStatus = document.getElementById("pdfStatus");
const generateButton = document.getElementById("generateButton");

// Keep each room's generation settings and uploaded PDF separate.
const storageKey = roomCode ? `quizGeneration:${roomCode}` : null;

let draft = {};

// Retrieve the saved generation draft, recovering from invalid JSON.
if (storageKey) {
    try {
        draft = JSON.parse(sessionStorage.getItem(storageKey) || "{}");
    } catch {
        draft = {};
    }
}

// Restore settings after returning from the upload page.
difficulty.value = draft.difficulty ?? "3";
courseName.value = draft.courseName ?? "";
quantity.value = draft.questionCount ?? "1";
topic.value = draft.topic ?? "";

pdfStatus.textContent = draft.uploadId
    ? `PDF uploaded: ${draft.fileName || "Ready"}`
    : "No PDF selected.";

// Require a room and an uploaded PDF before allowing generation.
generateButton.disabled = !roomCode || !draft.uploadId;
uploadPdfButton.disabled = !roomCode;

if (!roomCode) {
    pdfStatus.textContent = "Open this page from your room first.";
}

/**
 * Removes the uploaded PDF reference from the generation draft.
 * Preserves other generation settings and synchronizes session storage.
 * Used when the backend has consumed or can no longer locate the PDF.
 */
function clearUploadDraft() {
    delete draft.uploadId;
    delete draft.fileName;

    if (storageKey) {
        sessionStorage.setItem(storageKey, JSON.stringify(draft));
    }
}

// Preserve the current generation settings before opening the upload page.
uploadPdfButton.addEventListener("click", () => {
    draft = {
        ...draft,
        difficulty: difficulty.value,
        courseName: courseName.value,
        questionCount: quantity.value,
        topic: topic.value
    };

    sessionStorage.setItem(storageKey, JSON.stringify(draft));

    window.location.href =
        `/upload.html?roomCode=${encodeURIComponent(roomCode)}`;
});

// Validate settings, generate the quiz, and save the results.
generateButton.addEventListener("click", async () => {
    const questionCount = Number(quantity.value);

    // Match the backend's supported question count range.
    if (
        !Number.isInteger(questionCount) ||
        questionCount < 1 ||
        questionCount > 50
    ) {
        pdfStatus.textContent = "Choose between 1 and 50 questions.";
        return;
    }

    // Prevent overlapping generation requests and uploads.
    generateButton.disabled = true;
    uploadPdfButton.disabled = true;
    pdfStatus.textContent = "Generating quiz...";

    try {
        // Send the uploaded PDF identifier and settings to the backend.
        const response = await fetch(apiUrl("/api/generate-quiz"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                uploadId: draft.uploadId,
                questionCount,
                difficulty: Number(difficulty.value),
                courseName: courseName.value.trim(),
                topic: topic.value
            })
        });

        // The backend deletes PDFs after generation attempts.
        // A missing PDF or failed generation requires another upload.
        if (response.status === 404 || response.status === 502) {
            clearUploadDraft();
        }

        // Successful generation also consumes the uploaded PDF.
        if (response.ok) {
            clearUploadDraft();
        }

        const quiz = await response.json();

        if (!response.ok) {
            const message = quiz.error || "Generation failed.";

            if (!draft.uploadId) {
                throw new Error(`${message} Please upload the PDF again.`);
            }

            throw new Error(message);
        }

        // Store the generated quiz in the multiplayer room.
        await updateDoc(doc(db, "rooms", roomCode), {
            quiz,
            quizStatus: "ready"
        });

        // Save a personal copy of the quiz for future use.
        // Failure to save this copy does not prevent multiplayer gameplay.
        try {
            const user = auth.currentUser;

            if (user) {
                await addDoc(collection(db, "users", user.uid, "quizzes"), {
                    title: `${courseName.value.trim() || "Quiz"} - ${topic.value || "General"}`,
                    quiz,
                    createdAt: serverTimestamp()
                });
            }
        } catch (saveError) {
            console.error("Couldn't save quiz", saveError);
        }

        // Return the host to the lobby after successful generation.
        pdfStatus.textContent = "Quiz generated successfully.";
        window.alert("Quiz generated! Returning to the lobby.");

        window.location.href =
            `/rooms.html?roomCode=${encodeURIComponent(roomCode)}`;
    } catch (error) {
        console.error(error);
        pdfStatus.textContent = error.message;
    } finally {
        // Require another PDF upload if the previous one was consumed.
        generateButton.disabled = !roomCode || !draft.uploadId;
        uploadPdfButton.disabled = !roomCode;
    }
});