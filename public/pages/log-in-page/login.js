const API_URL = "http://localhost:3000";

const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const errorMessage = document.querySelector("#error");

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.style.display = "block";
}

function hideError() {
  errorMessage.style.display = "none";
}

const activeStyle = "bg-teal-900 text-white";
const inactiveStyle = "text-slate-600 hover:text-slate-900";

function showTab(tabName) {
  hideError();

  const isLogin = tabName === "login";

  loginForm.style.display = isLogin ? "block" : "none";
  registerForm.style.display = isLogin ? "none" : "block";

  document.querySelector("#tab-login").className =
    `flex-1 rounded-full py-2 text-center text-sm font-medium ${isLogin ? activeStyle : inactiveStyle}`;

  document.querySelector("#tab-register").className =
    `flex-1 rounded-full py-2 text-center text-sm font-medium ${!isLogin ? activeStyle : inactiveStyle}`;

  document.querySelector("#heading").textContent = isLogin
    ? "Welcome back"
    : "Create your account";

  document.querySelector("#subheading").textContent = isLogin
    ? "Sign in to manage your listings and orders."
    : "One account lets you both sell and buy.";

  document.title = isLogin
    ? "Login | Aperture & Tone"
    : "Sign Up | Aperture & Tone";
}

document.querySelector("#tab-login").addEventListener("click", function () {
  showTab("login");
});

document.querySelector("#tab-register").addEventListener("click", function () {
  showTab("register");
});

document.querySelectorAll("[data-toggle]").forEach(function (button) {
  button.addEventListener("click", function () {
    const passwordInput = document.getElementById(button.dataset.toggle);
    if (passwordInput.type === "password") passwordInput.type = "text";
    else passwordInput.type = "password";
  });
});

function saveLogin(data) {
  localStorage.setItem("token", data.accessToken);
  localStorage.setItem("user", JSON.stringify(data.user));

  if (data.user.role === "admin")
    window.location.href = "../dashboard-page/dashboard.html";
  else window.location.href = "../../index.html";
}

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  hideError();

  const loginButton = document.querySelector("#login-btn");
  loginButton.disabled = true;
  loginButton.textContent = "Loading...";

  try {
    const email = document.querySelector("#login-email").value.trim();
    const password = document.querySelector("#login-password").value;

    const response = await fetch(API_URL + "/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email,
        password: password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      showError("Wrong email or password.");
      return;
    }

    if (data.user.isActive === false) {
      showError("Your account has been banned.");
      return;
    }

    saveLogin(data);
  } catch (error) {
    showError("Cannot signin.");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Sign In";
  }
});

registerForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  hideError();

  const name = document.querySelector("#reg-name").value.trim();
  const email = document.querySelector("#reg-email").value.trim();
  const password = document.querySelector("#reg-password").value;
  const confirmPassword = document.querySelector("#reg-confirm").value;

  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$!%*?&])[A-Za-z\d@#$!%*?&]{8,}$/;

  if (!passwordRegex.test(password)) {
    showError(
      "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
    );
    return;
  }

  if (password !== confirmPassword) {
    showError("The two passwords do not match.");
    return;
  }

  const registerButton = document.querySelector("#register-btn");
  registerButton.disabled = true;
  registerButton.textContent = "Loading...";

  try {
    const response = await fetch(API_URL + "/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: name,
        email: email,
        password: password,
        role: "user",
        isActive: true,
        createdAt: new Date().toISOString(),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      showError(
        String(data).includes("already")
          ? "This email is already registered."
          : String(data),
      );
      return;
    }
    saveLogin(data);
  } catch (error) {
    showError("Cannot create the account right now. Try again later..");
  } finally {
    registerButton.disabled = false;
    registerButton.textContent = "Create Account";
  }
});

const urlParameters = new URLSearchParams(window.location.search);

if (urlParameters.get("tab") === "register") showTab("register");
else showTab("login");
