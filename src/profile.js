import "bootstrap/dist/css/bootstrap.min.css";

import "bootstrap-icons/font/bootstrap-icons.css";
import "/src/components/site-navbar.js";
import { db } from "./firebaseConfig.js";
import { onAuthReady } from "/src/authentication.js";

import { doc, getDoc, setDoc } from "firebase/firestore";

// Profile form and interface elements.
const profileForm = document.getElementById("profileForm");

const profileImage = document.getElementById("profileImage");
const imageUpload = document.getElementById("imageUpload");

const fullName = document.getElementById("fullName");
const username = document.getElementById("username");
const email = document.getElementById("email");
const phone = document.getElementById("phone");

const displayName = document.getElementById("displayName");
const displayEmail = document.getElementById("displayEmail");

const editButton = document.getElementById("editButton");
const saveButton = document.getElementById("saveButton");
const cancelButton = document.getElementById("cancelButton");

const removePhoto = document.getElementById("removePhoto");
const profileMessage = document.getElementById("profileMessage");

// Default profile image.
const defaultImage = "/Public/images/default-avatar.png";

// Temporary image URL, saved form values, and authentication state.
let currentImageURL = null;
let savedData = {};
let currentUser = null;

// Load the user's profile from Firestore after authentication.
onAuthReady(async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUser = user;

  try {
    const userRef = doc(db, "users", user.uid);
    const userSnapshot = await getDoc(userRef);

    if (userSnapshot.exists()) {
      const data = userSnapshot.data();

      fullName.value = data.displayName || "";
      username.value = data.username || "";
      email.value = data.email || user.email;
      phone.value = data.phone || "";

      displayName.textContent = data.displayName || "Your Name";

      displayEmail.textContent = data.email || user.email;

      // Retain the loaded values for restoring cancelled edits.
      savedData = getProfileData();
    } else {
      console.log("User profile not found in Firestore.");
    }
  } catch (error) {
    console.error("Error loading profile:", error);
    profileMessage.textContent = "Could not load your profile.";
  }
});

/**
 * Enables or disables editable profile fields and updates button visibility.
 *
 * @param {boolean} enabled - Whether profile editing is enabled.
 */
function setEditing(enabled) {
  fullName.disabled = !enabled;
  username.disabled = !enabled;
  phone.disabled = !enabled;

  editButton.hidden = enabled;
  saveButton.hidden = !enabled;
  cancelButton.hidden = !enabled;
}

/**
 * Captures the current profile form values and displayed image URL.
 * Used to restore the previous profile state when changes are cancelled.
 *
 * @returns {Object} Current profile values and image URL.
 */
function getProfileData() {
  return {
    fullName: fullName.value,
    username: username.value,
    email: email.value,
    phone: phone.value,
    image: profileImage.src,
  };
}

// Preserve existing profile values before enabling editing.
editButton.addEventListener("click", function () {
  savedData = getProfileData();

  setEditing(true);

  profileMessage.textContent = "";
});

// Restore the saved profile values and exit editing mode.
cancelButton.addEventListener("click", function () {
  fullName.value = savedData.fullName;
  username.value = savedData.username;
  email.value = savedData.email;
  phone.value = savedData.phone;

  profileImage.src = savedData.image;

  displayName.textContent = savedData.fullName || "Your Name";

  setEditing(false);

  profileMessage.textContent = "Changes cancelled.";
  profileMessage.style.color = "#777";
});

// Validate and save profile information to Firestore.
profileForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!profileForm.checkValidity()) {
    profileForm.reportValidity();
    return;
  }

  if (!currentUser) {
    profileMessage.textContent = "Please log in first.";
    return;
  }

  try {
    const userRef = doc(db, "users", currentUser.uid);

    // Merge updated profile fields without overwriting unrelated user data.
    await setDoc(
      userRef,
      {
        displayName: fullName.value,
        username: username.value,
        email: email.value,
        phone: phone.value,
      },
      { merge: true },
    );

    // Update the displayed profile information after saving successfully.
    displayName.textContent = fullName.value || "Your Name";
    displayEmail.textContent = email.value;

    setEditing(false);

    profileMessage.textContent = "Profile updated successfully!";

    profileMessage.style.color = "green";

    savedData = getProfileData();
  } catch (error) {
    console.error("Error saving profile:", error);

    profileMessage.textContent =
      "Could not save your profile. Please try again.";

    profileMessage.style.color = "red";
  }
});

// Validate and preview a locally selected profile picture.
// The image is temporary and is not uploaded to persistent storage.
imageUpload.addEventListener("change", function () {
  const file = this.files[0];

  if (!file) {
    return;
  }

  if (!file.type.startsWith("image/")) {
    alert("Please select an image file.");
    this.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("Please select an image smaller than 5 MB.");
    this.value = "";
    return;
  }

  // Release the previous temporary image URL before creating another.
  if (currentImageURL) {
    URL.revokeObjectURL(currentImageURL);
  }

  currentImageURL = URL.createObjectURL(file);

  profileImage.src = currentImageURL;
});

// Remove the temporary profile picture and restore the default avatar.
removePhoto.addEventListener("click", function () {
  if (currentImageURL) {
    URL.revokeObjectURL(currentImageURL);
    currentImageURL = null;
  }

  profileImage.src = defaultImage;
  imageUpload.value = "";
});

// Password change panel elements.
const passwordButton = document.getElementById("passwordButton");
const passwordPanel = document.getElementById("passwordPanel");

// Toggle the visibility of the password change panel.
passwordButton.addEventListener("click", function () {
  passwordPanel.hidden = !passwordPanel.hidden;
});

// Password form demonstration.
// Validates basic input but does not modify Firebase Authentication credentials.
const passwordForm = document.getElementById("passwordForm");

passwordForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const password = document.getElementById("newPassword").value;

  if (password.length < 6) {
    return;
  }

  document.getElementById("passwordMessage").textContent =
    "Password form completed. Backend connection required.";

  document.getElementById("passwordMessage").style.color = "#777";

  passwordForm.reset();
});

// Privacy settings panel elements.
const privacyButton = document.getElementById("privacyButton");
const privacyPanel = document.getElementById("privacyPanel");

// Toggle the visibility of the privacy settings panel.
privacyButton.addEventListener("click", function () {
  privacyPanel.hidden = !privacyPanel.hidden;
});

// Initialize the page in read-only profile mode.
setEditing(false);

savedData = getProfileData();