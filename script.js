// ======================
// STORAGE HELPERS
// ======================
const get = (k) => JSON.parse(localStorage.getItem(k)) || [];
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));

// ======================
// OTP REQUEST (USER SIDE)
// ======================
function requestOTP() {
  const role = document.getElementById("role").value;
  const email = document.getElementById("email").value.trim().toLowerCase();

  if (!email) {
    alert("Please enter email first");
    return;
  }

  const admins = get("admins");
  const students = get("students");

  // GLOBAL EMAIL CHECK
  if (
    admins.some(a => a.email === email) ||
    students.some(s => s.email === email)
  ) {
    alert("This email ID has already been used");
    return;
  }

  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  const otpRequests = get("otpRequests");

  otpRequests.push({
    otp,
    email,
    role,
    used: false,
    createdAt: new Date().toISOString()
  });

  set("otpRequests", otpRequests);

  alert("OTP request sent. Contact admin for OTP.");
}

// ======================
// SIGNUP
// ======================
function signup() {
  const role = document.getElementById("role").value;
  const otp = document.getElementById("otp").value.trim();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!otp || !email || !username || !password) {
    alert("All fields are required");
    return;
  }

  const admins = get("admins");
  const students = get("students");

  // GLOBAL EMAIL CHECK
  if (
    admins.some(a => a.email === email) ||
    students.some(s => s.email === email)
  ) {
    alert("This email ID has already been used");
    return;
  }

  // ROLE-BASED USERNAME CHECK
  if (role === "admin") {
    if (admins.some(a => a.username === username)) {
      alert("Admin username already exists");
      return;
    }
  } else {
    if (students.some(s => s.username === username)) {
      alert("Student username already exists");
      return;
    }
  }

  // OTP VALIDATION
  const otpRequests = get("otpRequests");
  const validOtp = otpRequests.find(
    o =>
      o.otp === otp &&
      o.email === email &&
      o.role === role &&
      o.used === false
  );

  if (!validOtp) {
    alert("Invalid or already used OTP");
    return;
  }

  // MARK OTP USED
  validOtp.used = true;
  set("otpRequests", otpRequests);

  // SAVE USER WITH OTP TRACE
  if (role === "admin") {
    admins.push({ email, username, password, otpUsed: otp });
    set("admins", admins);
  } else {
    students.push({ email, username, password, otpUsed: otp });
    set("students", students);
  }

  alert("Account created successfully!");
  window.location.href = "index.html";
}

// ======================
// LOGIN
// ======================
function login() {
  const role = document.getElementById("role").value;
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  const users = get(role + "s");
  const validUser = users.find(
    u => u.username === username && u.password === password
  );

  if (!validUser) {
    alert("Invalid login credentials");
    return;
  }

  window.location.href = role + ".html";
}

// ======================
// PRIVATE KEY PANEL
// ======================
function loadPrivatePanel() {
  loadOTPTable();
  loadAdmins();
  loadStudents();
}

function loadOTPTable() {
  const table = document.getElementById("otpTable");
  table.innerHTML = "";

  get("otpRequests").forEach((o, i) => {
    table.innerHTML += `
      <tr>
        <td>${o.email}</td>
        <td>${o.role}</td>
        <td>${o.otp}</td>
        <td>${o.used ? "Used" : "Pending"}</td>
        <td>
          ${!o.used ? `<button onclick="markOtpUsed(${i})">Mark Used</button>` : "-"}
        </td>
      </tr>
    `;
  });
}

function markOtpUsed(index) {
  const otpRequests = get("otpRequests");
  otpRequests[index].used = true;
  set("otpRequests", otpRequests);
  loadOTPTable();
}


function loadAdmins() {
  const table = document.getElementById("adminTable");
  table.innerHTML = "";

  get("admins").forEach((a, i) => {
    table.innerHTML += `
      <tr>
        <td>${a.email}</td>
        <td>${a.username}</td>
        <td>${a.password}</td>
        <td>${a.otpUsed}</td>
        <td><button onclick="deleteAdmin(${i})">Delete</button></td>
      </tr>
    `;
  });
}

function loadStudents() {
  const table = document.getElementById("studentTable");
  table.innerHTML = "";

  get("students").forEach((s, i) => {
    table.innerHTML += `
      <tr>
        <td>${s.email}</td>
        <td>${s.username}</td>
        <td>${s.password}</td>
        <td>${s.otpUsed}</td>
        <td><button onclick="deleteStudent(${i})">Delete</button></td>
      </tr>
    `;
  });
}

function deleteAdmin(i) {
  const admins = get("admins");
  admins.splice(i, 1);
  set("admins", admins);
  loadAdmins();
}

function deleteStudent(i) {
  const students = get("students");
  students.splice(i, 1);
  set("students", students);
  loadStudents();
}

// ======================
// CALENDAR
// ======================
let m, y, isAdmin;

function initCalendar(adminMode) {
  isAdmin = adminMode;
  const d = new Date();
  m = d.getMonth();
  y = d.getFullYear();
  renderCalendar();
}

function changeMonth(step) {
  m += step;
  if (m < 0) { m = 11; y--; }
  if (m > 11) { m = 0; y++; }
  renderCalendar();
}

function renderCalendar() {
  const calendar = document.getElementById("calendar");
  const monthYear = document.getElementById("monthYear");

  calendar.innerHTML = "";
  monthYear.innerText = new Date(y, m).toLocaleString("default", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const events = get("calendarEvents");

  for (let i = 0; i < firstDay; i++) calendar.innerHTML += "<div></div>";

  for (let day = 1; day <= daysInMonth; day++) {
    const date =
      `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    const dayEvents = events.filter(e => e.date === date);

    calendar.innerHTML += `
      <div class="day" onclick="openModal('${date}')">
        <div class="day-number">${day}</div>
        ${dayEvents.map(e =>
          `<div class="event-tag ${e.type}">${e.title}</div>`
        ).join("")}
      </div>
    `;
  }
}

// ======================
// EVENTS
// ======================
function addEvent() {
  const title = eventTitle.value.trim();
  const date = eventDate.value;
  const type = eventType.value;
  const desc = eventDesc.value.trim();

  if (!title || !date) {
    alert("Title and date required");
    return;
  }

  const events = get("calendarEvents");
  events.push({ title, date, type, desc });
  set("calendarEvents", events);

  showNotification("Event added successfully");
  renderCalendar();
}

function openModal(date) {
  const modal = document.getElementById("eventModal");
  const modalEvents = document.getElementById("modalEvents");

  modalEvents.innerHTML = "";
  const events = get("calendarEvents").filter(e => e.date === date);

  if (!events.length) {
    modalEvents.innerText = "No events";
  } else {
    events.forEach((e, i) => {
      modalEvents.innerHTML += `
        <div class="event-tag ${e.type}">
          ${e.title}<br>${e.desc || ""}
          ${isAdmin ? `<button onclick="deleteEvent('${date}', ${i})">Delete</button>` : ""}
        </div>
      `;
    });
  }

  modal.style.display = "flex";
}

function deleteEvent(date, index) {
  const events = get("calendarEvents");
  const filtered = events.filter(e => e.date === date);
  const target = filtered[index];

  events.splice(events.indexOf(target), 1);
  set("calendarEvents", events);

  document.getElementById("eventModal").style.display = "none";
  renderCalendar();
}

function closeModal() {
  document.getElementById("eventModal").style.display = "none";
}

// ======================
// NOTIFICATION
// ======================
function showNotification(text) {
  const n = document.getElementById("notification");
  n.innerText = text;
  n.classList.add("show");
  setTimeout(() => n.classList.remove("show"), 3000);
}
function showSection(type) {
  document.querySelectorAll(".section").forEach(sec => {
    sec.classList.remove("active");
    sec.style.display = "none";
  });

  const target = document.getElementById(type);
  target.style.display = "block";
  target.classList.add("active");
}
