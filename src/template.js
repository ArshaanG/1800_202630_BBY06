import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap";
import "bootstrap-icons/font/bootstrap-icons.css";

import { onAuthReady } from "/src/authentication.js";
import { db, auth } from "./firebaseConfig.js";

import {
    doc,
    getDoc,
    updateDoc,
    setDoc,
    increment,
    onSnapshot,
    addDoc,
    collection,
    limit,
    orderBy,
    query,
    serverTimestamp
} from "firebase/firestore";

// ==================== CHAT ====================

/**
 * Creates and appends a chat message to the chat interface.
 * Uses textContent to prevent message content from being interpreted as HTML.
 *
 * @param {string} username - Display name of the message sender.
 * @param {string} content - Message content.
 */
function addMessage(username, content) {
    const message = document.createElement("div");
    message.className = "bg-body-tertiary border rounded-3 p-3 mb-2";

    const name = document.createElement("div");
    name.className = "fw-bold small text-primary mb-1";
    name.textContent = username;

    const text = document.createElement("div");
    text.className = "fs-6 lh-sm text-break m-0 p-0";
    text.textContent = content;

    message.append(name, text);

    const messages = document.getElementById("chatMessages");
    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
}

/**
 * Initializes real-time room chat and handles message submission.
 * Displays the 50 most recent messages in chronological order.
 *
 * @param {string} senderName - Display name of the current player.
 */
function startChat(senderName) {
    const form = document.getElementById("chatForm");
    const input = document.getElementById("chatInput");
    const messages = document.getElementById("chatMessages");
    const messagesRef = collection(db, "rooms", quizRoomCode, "messages");

    const recentMessages = query(
        messagesRef,
        orderBy("createdAt", "desc"),
        limit(50)
    );

    // Rebuild the chat when Firestore reports a change.
    const unsubscribe = onSnapshot(recentMessages, (snapshot) => {
        messages.replaceChildren();

        // Reverse the descending query results to display oldest first.
        for (const messageDoc of [...snapshot.docs].reverse()) {
            const { senderName, content } = messageDoc.data();
            addMessage(senderName, content);
        }
    }, (error) => {
        console.error("Could not load chat messages:", error);
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const content = input.value.trim();

        if (!content || input.disabled) return;

        // Prevent overlapping message submissions.
        input.disabled = true;

        try {
            await addDoc(messagesRef, {
                senderName,
                content,
                createdAt: serverTimestamp()
            });

            input.value = "";
        } catch (error) {
            console.error("Could not send chat message:", error);
            window.alert("Couldn't send your message. Try again.");
        } finally {
            input.disabled = false;
            input.focus();
        }
    });

    window.addEventListener("beforeunload", unsubscribe, { once: true });
}

// ==================== QUIZ AND RACE STATE ====================

let quizData = null;

let currentQuestionIndex = 0;
let hasAnswered = false;
let userScore = 0;
let answerHistory = [];
let isSubmittingResults = false;

// Race visualization state.
let raceUnsubscribe = null;
let racePlayerOrder = [];
let raceInitialized = false;

const raceTrack = document.getElementById("raceTrack");

// Room and player identifiers.
const quizRoomCode = new URLSearchParams(window.location.search).get("roomCode");
const playerId = sessionStorage.getItem("playerId");

// Quiz interface elements.
const questionProgress = document.getElementById("questionProgress");
const questionText = document.getElementById("questionText");
const nextButton = document.getElementById("nextButton");

const multipleAnswers = document.getElementById("multipleAnswers");
const writtenAnswers = document.getElementById("writtenAnswers");
const trueFalseAnswers = document.getElementById("trueFalseAnswers");

const writtenInput = writtenAnswers.querySelector("input");

const ANSWER_INPUT_SELECTOR =
    "#multipleAnswers input, #writtenAnswers input, #trueFalseAnswers input";

// Create an accessible feedback element above the navigation controls.
const feedback = document.createElement("p");
feedback.setAttribute("role", "status");
nextButton.parentElement.before(feedback);

// ==================== QUESTION DISPLAY HELPERS ====================

/**
 * Retrieves the question at the current quiz position.
 *
 * @returns {Object} The current question object.
 */
function getCurrentQuestion() {
    return quizData.questions[currentQuestionIndex];
}

/**
 * Hides all answer formats before displaying the appropriate one.
 */
function hideAnswerFormats() {
    multipleAnswers.hidden = true;
    writtenAnswers.hidden = true;
    trueFalseAnswers.hidden = true;
}

/**
 * Populates radio button values and labels with the available answers.
 *
 * @param {HTMLFieldSetElement} fieldset - Answer fieldset to populate.
 * @param {string[]} answers - Available answer choices.
 */
function populateChoices(fieldset, answers) {
    const inputs = fieldset.querySelectorAll("input[type='radio']");

    inputs.forEach((input, index) => {
        input.value = answers[index];

        const label = fieldset.querySelector(`label[for="${input.id}"]`);
        label.textContent = answers[index];
    });
}

// ==================== RACE VISUALIZATION ====================

/**
 * Generates SVG markup for a race car using the specified body color.
 *
 * @param {string} [color="#0d6efd"] - Race car body color.
 * @returns {string} SVG markup representing the race car.
 */
function getCarSvg(color = "#0d6efd") {
    return `
      <svg viewBox="0 0 84 40" width="56" height="28"
           aria-hidden="true">

        <!-- Rear wheels -->
        <rect x="12" y="0" width="17" height="10"
              rx="3" fill="#111"/>
        <rect x="12" y="30" width="17" height="10"
              rx="3" fill="#111"/>

        <!-- Front wheels -->
        <rect x="56" y="2" width="14" height="9"
              rx="3" fill="#111"/>
        <rect x="56" y="29" width="14" height="9"
              rx="3" fill="#111"/>

        <!-- Suspension -->
        <path d="M20 7 V33 M63 7 V33"
              stroke="#777" stroke-width="3"/>

        <!-- Rear wing -->
        <rect x="4" y="3" width="9" height="34"
              rx="1.5" fill="${color}"/>

        <!-- Main body and nose -->
        <path d="M12 15 L30 10 L43 11 L51 17
                 L73 17 L78 20 L73 23 L51 23
                 L43 29 L30 30 L12 25 Z"
              fill="${color}"/>

        <!-- Sidepod highlights -->
        <path d="M28 11 H42 L47 16 H28 Z
                 M28 29 H42 L47 24 H28 Z"
              fill="white" opacity="0.22"/>

        <!-- Cockpit -->
        <ellipse cx="39" cy="20" rx="9" ry="6"
                 fill="#161616"/>

        <!-- Driver's helmet -->
        <circle cx="41" cy="20" r="4"
                fill="#e5e7eb"/>

        <!-- Front wing -->
        <rect x="72" y="5" width="8" height="30"
              rx="1.5" fill="${color}"/>

        <!-- Front wing highlight -->
        <path d="M75 8 V32"
              stroke="white" opacity="0.4"
              stroke-width="1.5"/>

      </svg>
    `;
}

/**
 * Assigns a race car color based on a player's lane index.
 * Cycles through the palette if the number of players exceeds its length.
 *
 * @param {number} index - Player's lane index.
 * @returns {string} Hexadecimal color value.
 */
function getPlayerColor(index) {
    const colors = [
        "#0d6efd",
        "#dc3545",
        "#198754",
        "#ffc107",
        "#6f42c1",
        "#fd7e14",
        "#20c997",
        "#e83e8c"
    ];

    return colors[index % colors.length];
}

/**
 * Builds the race track with one lane and car per player.
 * Sorts players alphabetically to maintain consistent lane ordering.
 *
 * @param {Object} players - Room players indexed by player ID.
 */
function buildRaceTrack(players) {
    raceTrack.innerHTML = "";

    racePlayerOrder = Object.entries(players)
        .sort(([, a], [, b]) => {
            const nameA = a?.name || "";
            const nameB = b?.name || "";

            return nameA.localeCompare(nameB);
        })
        .map(([id]) => id);

    racePlayerOrder.forEach((id, index) => {
        const player = players[id];
        const color = getPlayerColor(index);

        const lane = document.createElement("div");
        lane.className = "mb-3";

        lane.innerHTML = `
          <div class="d-flex justify-content-between small mb-1">
            <span class="race-player-name"></span>
            <span id="race-score-${id}">${player?.score || 0}</span>
          </div>
          <div class="race-lane position-relative border rounded bg-body-tertiary"
               style="height: 52px; overflow: hidden;">
            <div class="position-absolute top-0 bottom-0 end-0 border-start"
                 style="width: 10px; background:
                   repeating-linear-gradient(
                     45deg,
                     #000 0px,
                     #000 5px,
                     #fff 5px,
                     #fff 10px
                   );">
            </div>

            <div class="race-car position-absolute"
                 id="race-car-${id}"
                 style="
                   left: 0px;
                   top: 10px;
                   width: 56px;
                   height: 28px;
                   transition: left 0.5s ease-in-out;
                 ">
              ${getCarSvg(color)}
            </div>
          </div>
        `;

        // Render player names as literal text rather than HTML.
        lane.querySelector(".race-player-name").textContent =
            `${player?.name || "Guest"}${id === playerId ? " (You)" : ""}`;

        raceTrack.appendChild(lane);
    });

    raceInitialized = true;
}

/**
 * Updates each player's displayed score and race car position.
 * Progress represents correct answers relative to the total question count.
 *
 * @param {Object} players - Current room players indexed by player ID.
 */
function updateRaceTrack(players) {
    if (!quizData || !quizData.questions || quizData.questions.length === 0) return;

    const totalQuestions = quizData.questions.length;

    if (!raceInitialized) {
        buildRaceTrack(players);
    }

    racePlayerOrder.forEach((id) => {
        const player = players[id];

        if (!player) return;

        const car = document.getElementById(`race-car-${id}`);
        const scoreLabel = document.getElementById(`race-score-${id}`);

        if (!car || !scoreLabel) return;

        const score = player.score || 0;
        scoreLabel.textContent = score;

        // Clamp progress between zero and one.
        const progress = Math.max(0, Math.min(score / totalQuestions, 1));

        // Account for the car width and finish marker to keep it inside the lane.
        car.style.left = `calc(${progress * 100}% - ${progress * 66}px)`;
    });
}

/**
 * Subscribes to room updates to synchronize race progress between players.
 * Removes any previous race listener before creating a new one.
 */
function subscribeToRaceTrack() {
    if (!quizRoomCode) return;

    if (raceUnsubscribe) {
        raceUnsubscribe();
    }

    raceUnsubscribe = onSnapshot(doc(db, "rooms", quizRoomCode), (snap) => {
        if (!snap.exists()) return;

        const data = snap.data();
        const players = data.players || {};

        updateRaceTrack(players);
    });
}

// ==================== QUIZ GAMEPLAY ====================

/**
 * Displays the current question and its corresponding answer format.
 * Resets answer controls and feedback from the previous question.
 */
function displayQuestion() {
    const currentQuestion = getCurrentQuestion();

    hasAnswered = false;
    feedback.textContent = "";
    nextButton.textContent = "Submit";

    hideAnswerFormats();

    // Clear previous answers and enable controls again.
    document.querySelectorAll(ANSWER_INPUT_SELECTOR).forEach((input) => {
        input.disabled = false;

        if (input.type === "radio") {
            input.checked = false;
        } else {
            input.value = "";
        }
    });

    questionProgress.textContent =
        `Question ${currentQuestionIndex + 1} of ${quizData.questions.length}`;

    questionText.textContent = currentQuestion.question;

    // Display only the answer format required by the current question.
    switch (currentQuestion.type) {
        case "four_choice":
            populateChoices(multipleAnswers, currentQuestion.answers);
            multipleAnswers.hidden = false;
            break;

        case "two_choice":
            populateChoices(trueFalseAnswers, currentQuestion.answers);
            trueFalseAnswers.hidden = false;
            break;

        case "written":
            writtenAnswers.hidden = false;
            break;
    }
}

/**
 * Retrieves the player's entered or selected answer.
 *
 * @returns {string|null} The submitted text or selected radio button value,
 * or null if no radio button is selected.
 */
function getSelectedAnswer() {
    const currentQuestion = getCurrentQuestion();

    if (currentQuestion.type === "written") {
        return writtenInput.value.trim();
    }

    const fieldset = currentQuestion.type === "four_choice"
        ? multipleAnswers
        : trueFalseAnswers;

    const selected = fieldset.querySelector("input:checked");

    return selected ? selected.value : null;
}

/**
 * Checks whether an answer matches the current question's correct answer.
 * Written answers are compared without case sensitivity or outer whitespace.
 *
 * @param {string} answer - The player's submitted answer.
 * @returns {boolean} Whether the answer is correct.
 */
function checkAnswer(answer) {
    const currentQuestion = getCurrentQuestion();

    if (currentQuestion.type === "written") {
        return answer.trim().toLowerCase() ===
            currentQuestion.correctAnswer.trim().toLowerCase();
    }

    return answer === currentQuestion.correctAnswer;
}

/**
 * Records the player's submitted answer and updates their local score.
 *
 * @param {string} answer - The player's submitted answer.
 * @param {boolean} correct - Whether the answer was correct.
 */
function recordAnswer(answer, correct) {
    answerHistory.push({
        questionIndex: currentQuestionIndex,
        submittedAnswer: answer,
        correct: correct
    });

    if (correct) {
        userScore++;
    }
}

/**
 * Validates and grades the current answer, displays feedback, and updates
 * the player's multiplayer score when the answer is correct.
 * Disables answer controls until the player advances.
 */
function submitAnswer() {
    const answer = getSelectedAnswer();

    if (answer === null || answer === "") {
        feedback.textContent = "Please enter or select an answer.";
        return;
    }

    const correct = checkAnswer(answer);

    recordAnswer(answer, correct);

    if (correct) {
        feedback.textContent = "Correct!";

        updateDoc(doc(db, "rooms", quizRoomCode), {
            [`players.${playerId}.score`]: increment(1)
        }).catch(console.error);
    } else {
        feedback.textContent =
            `Incorrect. Correct answer: ${getCurrentQuestion().correctAnswer}`;
    }

    hasAnswered = true;

    document.querySelectorAll(ANSWER_INPUT_SELECTOR).forEach((input) => {
        input.disabled = true;
    });

    nextButton.textContent =
        currentQuestionIndex === quizData.questions.length - 1
            ? "Show results"
            : "Next";
}

/**
 * Advances to the next question or opens the results page if the quiz
 * has been completed.
 */
function nextQuestion() {
    currentQuestionIndex++;

    if (currentQuestionIndex < quizData.questions.length) {
        displayQuestion();
    } else {
        showResults();
    }
}

/**
 * Marks the player as finished, updates their cumulative leaderboard
 * statistics, and redirects to the results page.
 * Prevents repeated result submissions within the current page session.
 */
function showResults() {
    if (isSubmittingResults) return;

    isSubmittingResults = true;
    nextButton.disabled = true;

    const user = auth.currentUser;

    // Update room completion and persistent leaderboard statistics.
    Promise.all([
        updateDoc(doc(db, "rooms", quizRoomCode), {
            [`players.${playerId}.finished`]: true
        }),
        setDoc(doc(db, "scores", user.uid), {
            name: user.displayName || user.email.split("@")[0],
            totalScore: increment(userScore),
            gamesPlayed: increment(1),
        }, { merge: true })
    ]).then(() => {
        window.location.href =
            `/quiz-results.html?roomCode=${encodeURIComponent(quizRoomCode)}`;
    }).catch(console.error);
}

/**
 * Initializes quiz state and validates question data before gameplay.
 * Displays an error instead of starting if the quiz data is invalid.
 */
function startQuiz() {
    currentQuestionIndex = 0;
    hasAnswered = false;
    userScore = 0;
    answerHistory = [];

    feedback.textContent = "";
    hideAnswerFormats();
    nextButton.hidden = true;

    if (
        !quizData ||
        !Array.isArray(quizData.questions) ||
        quizData.questions.length === 0
    ) {
        questionProgress.textContent = "";
        questionText.textContent = "No questions available.";
        return;
    }

    // Check the basic structure of every question before displaying anything.
    const valid = quizData.questions.every((question) => {
        if (
            !question ||
            typeof question.question !== "string" ||
            typeof question.correctAnswer !== "string"
        ) {
            return false;
        }

        if (question.type === "written") {
            return true;
        }

        const expectedCount = {
            four_choice: 4,
            two_choice: 2
        }[question.type];

        // Choice questions must have the correct number of distinct answers
        // and must include their designated correct answer.
        return expectedCount !== undefined &&
            Array.isArray(question.answers) &&
            question.answers.length === expectedCount &&
            question.answers.every((answer) => typeof answer === "string") &&
            new Set(question.answers).size === expectedCount &&
            question.answers.includes(question.correctAnswer);
    });

    if (!valid) {
        questionProgress.textContent = "";
        questionText.textContent = "The quiz contains invalid question data.";
        return;
    }

    nextButton.hidden = false;
    displayQuestion();
}

// Submit the current answer or advance after grading.
nextButton.addEventListener("click", () => {
    if (hasAnswered) {
        nextQuestion();
    } else {
        submitAnswer();
    }
});

// ==================== INITIALIZATION ====================

/**
 * Retrieves the room's quiz from Firestore and initializes gameplay,
 * real-time race updates, and room chat.
 *
 * @returns {Promise<void>}
 */
async function loadRoomQuiz() {
    nextButton.hidden = true;
    questionText.textContent = "Loading quiz...";

    try {
        if (!quizRoomCode) {
            throw new Error("No room code was provided.");
        }

        const snapshot = await getDoc(doc(db, "rooms", quizRoomCode));

        if (!snapshot.exists()) {
            throw new Error("The room no longer exists.");
        }

        quizData = snapshot.data().quiz;

        startQuiz();
        subscribeToRaceTrack();
        startChat(snapshot.data().players?.[playerId]?.name || "Guest");
    } catch (error) {
        console.error(error);
        questionProgress.textContent = "";
        questionText.textContent = "Could not load the quiz.";
    }
}

// Wait for authentication before loading the room.
onAuthReady((user) => {
    if (user) {
        loadRoomQuiz();
    } else {
        window.location.href = "/index.html";
    }
});

// Remove the race listener when leaving the page.
window.addEventListener("beforeunload", () => {
    if (raceUnsubscribe) {
        raceUnsubscribe();
    }
});