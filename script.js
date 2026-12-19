// ========================================
// GS eFOOTBALL TOURNAMENT SYSTEM
// ========================================

// ADMIN SETTINGS
const ADMIN_PIN = "2468";
const ADMIN_PHONE = "0797220119";
const ENTRY_FEE = 100;

const STORAGE_KEY = "gsEfootballPlayers";
const SETTINGS_KEY = "gsEfootballSettings";

// GET HTML ELEMENTS
function getElement(id) {
    return document.getElementById(id);
}

// LOAD PARTICIPANTS
function getPlayers() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

// SAVE PARTICIPANTS
function savePlayers(players) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
}

// LOAD TOURNAMENT SETTINGS
function getSettings() {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {
        capacity: 24
    };
}

// COUNT ALL NON-REJECTED REGISTRATIONS
function occupiedPlaces(players) {
    return players.filter(p => p.status !== "rejected").length;
}

// FORMAT PHONE NUMBER
function formatPhone(phone) {
    phone = phone.replace(/[\s-]/g, "");

    if (phone.startsWith("+254")) {
        phone = "0" + phone.slice(4);
    }

    if (phone.startsWith("254")) {
        phone = "0" + phone.slice(3);
    }

    return phone;
}

// CHECK PHONE NUMBER
function validPhone(phone) {
    return /^0[17]\d{8}$/.test(phone);
}

// CREATE REGISTRATION NUMBER
function generateID() {
    return "GS-" + Date.now().toString().slice(-8);
}

// DISPLAY MESSAGES
function showMessage(id, message, type) {
    const element = getElement(id);
    element.textContent = message;
    element.className = type;
}

// ========================================
// PARTICIPANT REGISTRATION
// ========================================

let currentPlayerID = null;

getElement("registrationForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const name = getElement("playerName").value.trim();
    const phone = formatPhone(getElement("phone").value);

    if (name.length < 2) {
        showMessage(
            "registrationMessage",
            "Enter your full name.",
            "error"
        );
        return;
    }

    if (!validPhone(phone)) {
        showMessage(
            "registrationMessage",
            "Enter a valid Kenyan phone number.",
            "error"
        );
        return;
    }

    if (!getElement("paymentAcknowledged").checked) {
        showMessage(
            "registrationMessage",
            "Confirm the payment instructions first.",
            "error"
        );
        return;
    }

    const players = getPlayers();
    const settings = getSettings();

    const existing = players.find(p =>
        p.phone === phone && p.status !== "rejected"
    );

    if (existing) {
        showMessage(
            "registrationMessage",
            "This phone number is already registered.",
            "error"
        );
        return;
    }

    if (occupiedPlaces(players) >= settings.capacity) {
        showMessage(
            "registrationMessage",
            "Tournament registration is full.",
            "error"
        );
        return;
    }

    const player = {
        id: generateID(),
        name: name,
        phone: phone,
        mpesaRef: "",
        amount: ENTRY_FEE,
        status: "awaiting_reference",
        date: new Date().toLocaleString()
    };

    players.push(player);

    savePlayers(players);

    currentPlayerID = player.id;

    getElement("paymentPrompt").textContent =
        "Pay KSh 100 to M-Pesa number " +
        ADMIN_PHONE +
        ". Your registration number is " +
        player.id +
        ". Enter your M-Pesa code after payment.";

    getElement("registrationForm").classList.add("hidden");

    getElement("referenceForm").classList.remove("hidden");

    getElement("mpesaRef").focus();

    if (!getElement("adminPanel").classList.contains("hidden")) {
        updateDashboard();
    }
});

// ========================================
// M-PESA REFERENCE SUBMISSION
// ========================================

getElement("referenceForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const reference = getElement("mpesaRef")
        .value.trim().toUpperCase();

    if (!/^[A-Z0-9]{8,15}$/.test(reference)) {
        showMessage(
            "referenceMessage",
            "Enter a valid M-Pesa transaction code.",
            "error"
        );
        return;
    }

    const players = getPlayers();

    const player = players.find(p => p.id === currentPlayerID);

    if (!player) {
        showMessage(
            "referenceMessage",
            "Registration not found. Start again.",
            "error"
        );
        return;
    }

    const duplicate = players.find(p =>
        p.id !== player.id && p.mpesaRef === reference
    );

    if (duplicate) {
        showMessage(
            "referenceMessage",
            "This M-Pesa code has already been submitted.",
            "error"
        );
        return;
    }

    player.mpesaRef = reference;
    player.status = "pending";

    savePlayers(players);

    getElement("referenceForm").classList.add("hidden");

    getElement("registrationForm").reset();

    getElement("registrationForm").classList.remove("hidden");

    showMessage(
        "registrationMessage",
        "Payment reference submitted! Wait for admin verification. Your registration ID is " +
        player.id,
        "success"
    );

    getElement("mpesaRef").value = "";

    currentPlayerID = null;

    if (!getElement("adminPanel").classList.contains("hidden")) {
        updateDashboard();
    }
});

// BACK BUTTON
getElement("backToDetails").addEventListener("click", function() {

    getElement("referenceForm").classList.add("hidden");

    getElement("registrationForm").classList.remove("hidden");

});

// ========================================
// CHECK REGISTRATION STATUS
// ========================================

getElement("checkStatus").addEventListener("click", function() {

    const phone = formatPhone(getElement("statusPhone").value);

    const result = getElement("statusResult");

    if (!validPhone(phone)) {
        result.textContent = "Enter a valid phone number.";
        return;
    }

    const players = getPlayers();

    const player = players.find(p => p.phone === phone);

    if (!player) {
        result.textContent = "No registration found.";
        return;
    }

    let statusText = "";

    if (player.status === "pending") {
        statusText = "Payment is awaiting admin verification.";
    } else if (player.status === "confirmed") {
        statusText = "PAYMENT VERIFIED! YOUR PLACE IS CONFIRMED.";
    } else if (player.status === "rejected") {
        statusText = "Payment rejected. Contact the tournament admin.";
    } else {
        statusText = "Waiting for M-Pesa reference code.";
    }

    result.textContent =
        player.name + " | " +
        player.id + " | " +
        statusText;

});

// ========================================
// ADMIN LOGIN
// ========================================

getElement("adminLoginForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const pin = getElement("adminPin").value;

    if (pin === ADMIN_PIN) {

        getElement("adminLoginCard").classList.add("hidden");

        getElement("adminPanel").classList.remove("hidden");

        updateDashboard();

    } else {

        showMessage(
            "adminLoginMessage",
            "Incorrect admin PIN.",
            "error"
        );

    }

});

// ADMIN LOGOUT
getElement("adminLogout").addEventListener("click", function() {

    getElement("adminPanel").classList.add("hidden");

    getElement("adminLoginCard").classList.remove("hidden");

    getElement("adminPin").value = "";

});

// ========================================
// SAVE TOURNAMENT CAPACITY
// ========================================

getElement("saveCapacity").addEventListener("click", function() {

    const capacity = Number(getElement("capacity").value);

    const players = getPlayers();

    if (capacity < occupiedPlaces(players)) {
        alert("Capacity cannot be lower than existing registrations.");
        return;
    }

    localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ capacity: capacity })
    );

    updateDashboard();

    alert("Tournament capacity updated successfully.");

});

// ========================================
// ADMIN DASHBOARD
// ========================================

function updateDashboard() {

    const players = getPlayers();

    const settings = getSettings();

    const confirmed = players.filter(
        p => p.status === "confirmed"
    ).length;

    const pending = players.filter(
        p => p.status === "pending"
    ).length;

    const collected = confirmed * ENTRY_FEE;

    getElement("confirmedCount").textContent = confirmed;

    getElement("pendingCount").textContent = pending;

    getElement("totalCollected").textContent =
        "KSh " + collected;

    getElement("placesLeft").textContent =
        Math.max(0, settings.capacity - occupiedPlaces(players));

    getElement("capacity").value = settings.capacity;

    const table = getElement("participantsTable");

    if (players.length === 0) {

        table.innerHTML =
            '<tr><td colspan="5">No participants yet.</td></tr>';

        return;
    }

    table.innerHTML = "";

    players.forEach(function(player) {

        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = player.name;

        const phoneCell = document.createElement("td");
        phoneCell.textContent = player.phone;

        const refCell = document.createElement("td");
        refCell.textContent = player.mpesaRef || "Not submitted";

        const statusCell = document.createElement("td");
        statusCell.textContent = player.status;

        const actionCell = document.createElement("td");

        if (player.status === "pending") {

            const approve = document.createElement("button");
            approve.textContent = "VERIFY";
            approve.className = "action-btn";
            approve.addEventListener("click", function() {
                verifyPayment(player.id);
            });

            const reject = document.createElement("button");
            reject.textContent = "REJECT";
            reject.className = "action-btn reject";
            reject.addEventListener("click", function() {
                rejectPayment(player.id);
            });

            actionCell.appendChild(approve);
            actionCell.appendChild(reject);

        } else {

            actionCell.textContent = "-";

        }

        row.appendChild(nameCell);
        row.appendChild(phoneCell);
        row.appendChild(refCell);
        row.appendChild(statusCell);
        row.appendChild(actionCell);

        table.appendChild(row);

    });

}

// ========================================
// VERIFY M-PESA PAYMENT
// ========================================

function verifyPayment(id) {

    const players = getPlayers();

    const player = players.find(p => p.id === id);

    if (!player || player.status !== "pending") {
        return;
    }

    if (!confirm(
        "Have you checked M-Pesa and confirmed KSh 100 for " +
        player.name + " with code " + player.mpesaRef + "?"
    )) {
        return;
    }

    const settings = getSettings();

    const confirmed = players.filter(
        p => p.status === "confirmed"
    ).length;

    if (confirmed >= settings.capacity) {
        alert("Tournament is full.");
        return;
    }

    player.status = "confirmed";

    player.verifiedDate = new Date().toLocaleString();

    savePlayers(players);

    updateDashboard();

    alert("Payment verified. Participant confirmed!");

}

// ========================================
// REJECT PAYMENT
// ========================================

function rejectPayment(id) {

    const players = getPlayers();

    const player = players.find(p => p.id === id);

    if (!player || player.status !== "pending") {
        return;
    }

    if (!confirm("Are you sure you want to reject this payment?")) {
        return;
    }

    player.status = "rejected";

    savePlayers(players);

    updateDashboard();

    alert("Payment rejected.");

}

// ========================================
// EXPORT PARTICIPANTS TO CSV
// ========================================

getElement("exportCsv").addEventListener("click", function() {

    const players = getPlayers();

    if (players.length === 0) {
        alert("No participants to export.");
        return;
    }

    const rows = [
        [
            "Registration ID",
            "Name",
            "Phone",
            "M-Pesa Reference",
            "Status",
            "Amount"
        ]
    ];

    players.forEach(function(player) {

        rows.push([
            player.id,
            player.name,
            player.phone,
            player.mpesaRef,
            player.status,
            player.status === "confirmed" ? ENTRY_FEE : 0
        ]);

    });

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\n");

    const blob = new Blob(
        [csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "GS_eFootball_Participants.csv";

    link.click();

    URL.revokeObjectURL(url);

});