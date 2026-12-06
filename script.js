/* =========================================================
   EcoPulse Climate Awareness Website - Script (script.js)
   Simple, beginner-friendly JavaScript for the Pledge page
   ========================================================= */

// Starting number of student pledges
let pledgeCount = 128;

// Get elements from pledge.html (only if they exist on the page)
const pledgeForm = document.getElementById("pledgeForm");
const nameInput = document.getElementById("studentName");
const actionSelect = document.getElementById("climateAction");
const countDisplay = document.getElementById("pledgeCount");
const statusMessage = document.getElementById("statusMessage");

// Run when the user submits the pledge form
if (pledgeForm) {
  pledgeForm.addEventListener("submit", function (event) {
    event.preventDefault(); // Stops page reload

    const name = nameInput.value.trim();
    const action = actionSelect.value;

    if (name === "") {
      statusMessage.textContent = "Please enter your name before submitting.";
      return;
    }

    // Increase pledge count and update the text on screen
    pledgeCount = pledgeCount + 1;
    countDisplay.textContent = pledgeCount;

    statusMessage.textContent =
      "Thank you, " + name + "! Your pledge to '" + action + "' is recorded.";

    pledgeForm.reset();
  });
}
