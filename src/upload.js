import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";

import { auth } from "./firebaseConfig.js";
import { onAuthStateChanged } from "firebase/auth";
import { apiUrl } from "./api.js";

// HTML element references.
const pdfInput = document.getElementById("pdfInput");
const browseButton = document.getElementById("browseButton");
const dropArea = document.getElementById("dropArea");
const uploadStatus = document.getElementById("uploadStatus");
const uploadDone = document.getElementById("uploadDone");
const uploadedFileName = document.getElementById("uploadedFileName");
const goToQuizButton = document.getElementById("goToQuizButton");

// Authentication and upload state.
let currentUser = null;
let currentUploadId = null;
let isUploading = false;

const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Redirect unauthenticated users to the login page.
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = "/login.html";
        return;
    }

    currentUser = user;
});

// Open the file picker.
browseButton.addEventListener("click", () => {
    pdfInput.click();
});

// Process files selected through the file picker.
pdfInput.addEventListener("change", async (event) => {
    const selectedFiles = event.target.files;

    if (!selectedFiles || selectedFiles.length === 0) {
        return;
    }

    await handleFiles(selectedFiles);

    // Reset the input so the same PDF can be selected again.
    pdfInput.value = "";
});

/**
 * Checks whether a file has a PDF MIME type, extension, and header.
 * This is a preliminary format check, not full PDF content validation.
 *
 * @param {File} file - The file to validate.
 * @returns {Promise<boolean>} Whether the file passes validation.
 */
async function isValidPDF(file) {
    if (
        file.type !== "application/pdf" ||
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        return false;
    }

    const header = await file.slice(0, 5).text();

    return header === "%PDF-";
}

/**
 * Validates and uploads a single selected or dropped PDF.
 * Prevents overlapping uploads and manages the upload status and controls.
 *
 * @param {FileList} files - Files selected or dropped by the user.
 * @returns {Promise<void>}
 */
async function handleFiles(files) {
    if (!currentUser || isUploading || files.length === 0) {
        return;
    }

    if (files.length !== 1) {
        uploadStatus.textContent = "Please upload one PDF at a time.";
        return;
    }

    const file = files[0];

    isUploading = true;
    browseButton.disabled = true;

    try {
        if (file.size > MAX_FILE_SIZE) {
            throw new Error("Please upload a PDF smaller than 10 MB.");
        }

        if (!(await isValidPDF(file))) {
            throw new Error("Only valid PDF files are allowed.");
        }

        await uploadPDF(file);
    } catch (error) {
        console.error(error);
        uploadStatus.textContent = `Upload failed: ${error.message}`;
    } finally {
        // Restore upload controls regardless of success or failure.
        isUploading = false;
        browseButton.disabled = false;
    }
}

/**
 * Sends a PDF to the backend and stores the returned upload ID.
 * Updates the interface to display the successful upload.
 *
 * @param {File} file - The validated PDF to upload.
 * @returns {Promise<void>}
 * @throws {Error} If the server response is invalid or the upload fails.
 */
async function uploadPDF(file) {
    currentUploadId = null;
    uploadStatus.textContent = `Uploading ${file.name}...`;

    const formData = new FormData();
    formData.append("pdf", file);

    const response = await fetch(apiUrl("/api/uploads"), {
        method: "POST",
        body: formData
    });

    // Check the response format before attempting to parse JSON.
    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.includes("application/json")) {
        throw new Error(`The upload server returned an unexpected response (HTTP ${response.status}).`);
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "The upload failed.");
    }

    if (!result.uploadId) {
        throw new Error("The server did not return an upload ID.");
    }

    // Retain upload information for the generation settings page.
    currentUploadId = result.uploadId;
    pdfInput.dataset.uploadedFileName = file.name;
    uploadStatus.textContent = `${file.name} uploaded successfully!`;

    showUploadDone(file.name);
}

/**
 * Hides the upload interface and displays the successful upload section.
 *
 * @param {string} fileName - The name of the uploaded PDF.
 */
function showUploadDone(fileName) {
    dropArea.hidden = true;
    document.querySelector("site-footer").hidden = true;

    uploadDone.hidden = false;
    uploadedFileName.textContent = `Uploaded file: ${fileName}`;
}

// Drag-and-drop event listeners.
dropArea.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropArea.classList.add("drag-over");
});

dropArea.addEventListener("dragleave", () => {
    dropArea.classList.remove("drag-over");
});

dropArea.addEventListener("drop", async (event) => {
    event.preventDefault();
    dropArea.classList.remove("drag-over");

    await handleFiles(event.dataTransfer.files);
});

// Save upload information to the room's generation draft before returning
// to generation settings.
goToQuizButton.addEventListener("click", () => {
    if (!currentUploadId) {
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get("roomCode");

    if (!roomCode) {
        uploadStatus.textContent =
            "Room information is missing. Open Upload from Generation Settings.";
        return;
    }

    // Use a room-specific storage key to keep generation drafts separate.
    const storageKey = `quizGeneration:${roomCode}`;

    let draft = {};

    // Preserve existing generation settings, or recover from invalid JSON.
    try {
        draft = JSON.parse(sessionStorage.getItem(storageKey) || "{}");
    } catch {
        draft = {};
    }

    draft.uploadId = currentUploadId;
    draft.fileName = pdfInput.dataset.uploadedFileName || "";

    sessionStorage.setItem(storageKey, JSON.stringify(draft));

    window.location.href =
        `/gen-settings.html?roomCode=${encodeURIComponent(roomCode)}`;
});