// frontend/script.js
const API = "http://localhost:5000";

// Elements
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const toggleFormLink = document.getElementById("toggleForm");
const formTitle = document.getElementById("formTitle");
const registerMsg = document.getElementById("registerMsg");
const loginMsg = document.getElementById("loginMsg");
const passwordInput = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const passwordStrengthEl = document.getElementById("passwordStrength");
const usersTableBody = document.querySelector("#usersTable tbody");

// ---------------- Password Strength ----------------
function checkPasswordStrength(value) {
  const hasUpper = /[A-Z]/.test(value);
  const hasLower = /[a-z]/.test(value);
  const hasNumber = /[0-9]/.test(value);
  const hasSpecial = /[@$!%*?&#]/.test(value);
  const lengthOK = value.length >= 8;

  if (!lengthOK) return { text: "Weak (min 8 chars)", cls: "strength-weak" };
  if (lengthOK && hasUpper && hasLower && hasNumber && hasSpecial) {
    return { text: "Strong ✅", cls: "strength-strong" };
  }
  return { text: "Medium ⚠️ (use upper, number, special)", cls: "strength-medium" };
}

passwordInput?.addEventListener("input", () => {
  const s = checkPasswordStrength(passwordInput.value);
  passwordStrengthEl.textContent = s.text;
  passwordStrengthEl.className = `password-strength ${s.cls}`;
});

// ---------------- CNIC validation (allow only digits and -) ----------------
const cnicInput = document.getElementById("cnic");
cnicInput?.addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/[^0-9-]/g, "");
});

// ---------------- Toggle Register / Login ----------------
toggleFormLink?.addEventListener("click", (e) => {
  e.preventDefault();
  if (registerForm.style.display === "none") {
    registerForm.style.display = "block";
    loginForm.style.display = "none";
    formTitle.textContent = "Register";
    toggleFormLink.textContent = "Login";
  } else {
    registerForm.style.display = "none";
    loginForm.style.display = "block";
    formTitle.textContent = "Login";
    toggleFormLink.textContent = "Register";
  }
});

// ---------------- Register Submit ----------------
registerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  registerMsg.textContent = ""; registerMsg.style.color = "";

  // Collect form data
  const payload = {
    firstName: document.getElementById("firstName").value.trim(),
    lastName:  document.getElementById("lastName").value.trim(),
    email:     document.getElementById("email").value.trim(),
    phone:     document.getElementById("phone").value.trim(),
    address:   document.getElementById("address").value.trim(),
    cnic:      document.getElementById("cnic").value.trim(),
    message:   document.getElementById("message").value.trim(),
    course:    document.getElementById("course").value,
    education: document.getElementById("education").value,
    password:  document.getElementById("password").value
  };

  // Basic checks
  if (payload.password !== confirmPassword.value) {
    registerMsg.textContent = "Passwords do not match!";
    registerMsg.style.color = "#e74c3c";
    return;
  }

  // CNIC simple pattern check (example: 5digits-7digits-1digit)
  if (!/^\d{5}-\d{7}-\d{1}$/.test(payload.cnic)) {
    registerMsg.textContent = "CNIC format invalid. Use 12345-1234567-1";
    registerMsg.style.color = "#e74c3c";
    return;
  }

  try {
    const res = await fetch(`${API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    registerMsg.textContent = data.message || "Server error";
    registerMsg.style.color = res.ok ? "#27ae60" : "#e74c3c";

    if (res.ok) {
      registerForm.reset();
      passwordStrengthEl.textContent = "";
      await loadUsers(); // refresh table
    }
  } catch (err) {
    registerMsg.textContent = "Network error";
    registerMsg.style.color = "#e74c3c";
  }
});

// ---------------- Login Submit ----------------
loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginMsg.textContent = ""; loginMsg.style.color = "";

  const payload = {
    email: document.getElementById("loginEmail").value.trim(),
    password: document.getElementById("loginPassword").value
  };

  try {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    loginMsg.textContent = data.message || "Server error";
    loginMsg.style.color = res.ok ? "#27ae60" : "#e74c3c";

    // On success we could save session or redirect; for demo we show message
    if (res.ok) {
      setTimeout(() => {
        // Show register form again or keep user on UI; here we reload table
        loginForm.reset();
        loginMsg.textContent = "Logged in — you can now manage users.";
      }, 500);
    }
  } catch (err) {
    loginMsg.textContent = "Network error";
    loginMsg.style.color = "#e74c3c";
  }
});

// ---------------- Load Users (Read) ----------------
async function loadUsers() {
  try {
    const res = await fetch(`${API}/users`);
    const users = await res.json();
    usersTableBody.innerHTML = "";
    users.forEach(u => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.firstName} ${u.lastName}</td>
        <td>${u.email}</td>
        <td>${u.cnic || ""}</td>
        <td>${u.phone || ""}</td>
        <td>${u.course || ""}</td>
        <td>${u.education || ""}</td>
        <td>
          <button class="action-btn edit-btn" data-id="${u._id}">Edit</button>
          <button class="action-btn delete-btn" data-id="${u._id}">Delete</button>
        </td>
      `;
      usersTableBody.appendChild(tr);
    });

    // Attach events to buttons
    document.querySelectorAll(".delete-btn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        if (!confirm("Delete this user?")) return;
        await fetch(`${API}/users/${id}`, { method: "DELETE" });
        loadUsers();
      });
    });

    document.querySelectorAll(".edit-btn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        const res = await fetch(`${API}/users/${id}`);
        const u = await res.json();
        // Fill register form with user data for editing
        document.getElementById("firstName").value = u.firstName;
        document.getElementById("lastName").value = u.lastName;
        document.getElementById("email").value = u.email;
        document.getElementById("phone").value = u.phone || "";
        document.getElementById("address").value = u.address || "";
        document.getElementById("cnic").value = u.cnic || "";
        document.getElementById("message").value = u.message || "";
        document.getElementById("course").value = u.course || "";
        document.getElementById("education").value = u.education || "";
        // For security, don't fill password; user can enter new password to change
        // Show Register form and change button text to 'Update'
        registerForm.style.display = "block";
        loginForm.style.display = "none";
        formTitle.textContent = "Edit User";
        toggleFormLink.textContent = "Login";

        // Change register submit to perform update (temporarily)
        const registerBtn = document.getElementById("registerBtn") || document.querySelector("#registerForm button[type='submit']");
        registerBtn.textContent = "Update";
        // Remove existing listener then add update listener
        // To keep it simple: when user clicks update, send PUT request to /users/:id
        registerForm.onsubmit = async (ev) => {
          ev.preventDefault();
          const payload = {
            firstName: document.getElementById("firstName").value.trim(),
            lastName: document.getElementById("lastName").value.trim(),
            email: document.getElementById("email").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            address: document.getElementById("address").value.trim(),
            cnic: document.getElementById("cnic").value.trim(),
            message: document.getElementById("message").value.trim(),
            course: document.getElementById("course").value,
            education: document.getElementById("education").value,
            password: document.getElementById("password").value || undefined
          };
          // If password empty, backend will not change password if undefined
          try {
            const r = await fetch(`${API}/users/${id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload)
            });
            const dd = await r.json();
            alert(dd.message || "Updated");
            registerForm.reset();
            registerBtn.textContent = "Register";
            registerForm.onsubmit = null; // revert to default handler
            loadUsers();
          } catch (err) {
            alert("Error updating user");
          }
        };
      });
    });

  } catch (err) {
    console.error("Load users error:", err);
  }
}


loadUsers();