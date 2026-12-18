(function () {
  const BASE = new URL(".", document.currentScript.src);

  const URLS = {
    home: new URL("index.html", BASE).href,
    login: new URL("pages/log-in-page/login.html", BASE).href,
    register: new URL("pages/log-in-page/login.html?tab=register", BASE).href,
    admin: new URL("pages/dashboard-page/dashboard.html", BASE).href,
    store: new URL("pages/my-store-page/my-store.html", BASE).href,
    myOrders: new URL("pages/my-orders-page/my-orders.html", BASE).href,
  };

  function getLogin() {
    const token = localStorage.getItem("token");
    let user = null;

    try {
      user = JSON.parse(localStorage.getItem("user"));
    } catch {
      user = null;
    }

    if (!token || !user) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      return { token: null, user: null };
    }

    return { token: token, user: user };
  }

  const login = getLogin();

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.href = URLS.home;
  }

  function redirectFor(access) {
    const user = login.user;

    if (access === "guest" && user) {
      return URLS.home;
    }

    if (!user && (access === "user" || access === "admin")) {
      return URLS.login;
    }

    if (access === "user" && user.role === "admin") {
      return URLS.admin;
    }

    if (access === "admin" && user.role !== "admin") {
      return URLS.home;
    }

    return null;
  }

  const target = redirectFor(document.body.dataset.access);

  if (target) {
    document.body.style.display = "none";
    window.location.href = target;
  }

  const LINK =
    "rounded-full px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100";

  const LINK_ACTIVE =
    "rounded-full bg-teal-900 px-4 py-1.5 text-sm font-medium text-white";

  const BUTTON =
    "rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium hover:bg-slate-50";

  const BUTTON_MAIN =
    "rounded-full bg-teal-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-teal-950";

  function getInitials(name) {
    return name
      .split(" ")
      .map(function (word) {
        return word.charAt(0);
      })
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }

  function showGuestNavbar(nav) {
    nav.innerHTML = `
      <a href="${URLS.login}" class="${BUTTON}">Login</a>
      <a href="${URLS.register}" class="${BUTTON_MAIN}">Register</a>
    `;
  }

  function showUserNavbar(nav) {
    const user = login.user;
    const isAdmin = user.role === "admin";
    const path = window.location.pathname;

    const initials = getInitials(user.name);
    const name = user.name;

    let mainLink = "";

    if (isAdmin) {
      mainLink = `
        <a href="${URLS.home}" class="${path === new URL(URLS.home).pathname ? LINK_ACTIVE : LINK}">
          Browse
        </a>

        <a href="${URLS.admin}" class="${path.includes("/dashboard-page/") ? LINK_ACTIVE : LINK}">
          Dashboard
        </a>
      `;
    } else {
      mainLink = `
        <a href="${URLS.home}" class="${path === new URL(URLS.home).pathname ? LINK_ACTIVE : LINK}">
          Browse
        </a>

        <a href="${URLS.store}" class="${path.includes("/my-store-page/") ? LINK_ACTIVE : LINK}">
          My Store
        </a>

        <a href="${URLS.myOrders}" class="${path.includes("/my-orders-page/") ? LINK_ACTIVE : LINK}">
          My Orders
        </a>
      `;
    }

    nav.innerHTML = `
      ${mainLink}

      <div class="ml-1 flex items-center gap-2 border-l border-slate-300 pl-3">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-teal-900 text-xs font-semibold text-white">
          ${initials}
        </span>
      </div>
      <button type="button" id="logout-btn" class="${BUTTON} ml-1">
        Logout
      </button>
    `;
  }

  function buildNavbar() {
    const nav = document.querySelector("#nav");
    if (login.user) showUserNavbar(nav);
    else showGuestNavbar(nav);

    nav.addEventListener("click", function (event) {
      if (event.target.id === "logout-btn") logout();
    });
  }

  buildNavbar();

  window.Auth = {
    user: login.user,
    token: login.token,
    logout: logout,
    redirectFor: redirectFor,
    urls: URLS,
  };
})();
