const loginForm = document.getElementById("admin-login");
const loginMessage = document.getElementById("admin-login-message");
const adminAuth = document.getElementById("admin-auth");
const adminPanel = document.getElementById("admin-panel");
const adminLogout = document.getElementById("admin-logout");
const adminRows = document.getElementById("admin-rows");
const adminStatusFilter = document.getElementById("admin-status-filter");
const adminSearch = document.getElementById("admin-search");
const adminExport = document.getElementById("admin-export");
const galleryForm = document.getElementById("gallery-form");
const galleryMessage = document.getElementById("gallery-message");
const adminGallery = document.getElementById("admin-gallery");
const detailsModal = document.getElementById("details-modal");
const detailsBody = document.getElementById("details-body");

let currentBookings = [];

const showAdmin = () => {
  adminAuth.hidden = true;
  adminPanel.hidden = false;
};

const showLogin = () => {
  adminAuth.hidden = false;
  adminPanel.hidden = true;
};

const request = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    credentials: "include",
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "Request failed");
  }
  return response.json();
};

const loadBookings = async () => {
  const bookings = await request("/api/bookings");
  return bookings;
};

const renderBookings = async () => {
  const bookings = await loadBookings();
  currentBookings = bookings;
  const statusFilter = adminStatusFilter.value;
  const query = adminSearch.value.trim().toLowerCase();
  const filtered = bookings.filter((booking) => {
    const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
    const matchesQuery =
      !query ||
      `${booking.name} ${booking.email} ${booking.cleaning_type} ${booking.address}`.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  if (!filtered.length) {
    adminRows.innerHTML = `<div class="admin-row"><span>No bookings yet.</span></div>`;
    return;
  }

  adminRows.innerHTML = filtered
    .map(
      (booking) => `
        <div class="admin-row" data-id="${booking.id}">
          <span>
            <strong>${booking.name}</strong><br />
            <span class="muted small">${booking.email}</span>
          </span>
          <span>${booking.cleaning_type} (${booking.frequency})</span>
          <span>${booking.date} at ${booking.time}</span>
          <span>${buildStatusPill(booking.status)}</span>
          <span>
            <button class="ghost" data-action="details">Details</button>
            <button class="primary" data-action="confirm">Confirm</button>
            <button class="ghost" data-action="complete">Complete</button>
            <button class="ghost" data-action="cancel">Cancel</button>
            <button class="ghost" data-action="delete">Delete</button>
          </span>
        </div>
      `
    )
    .join("");
};

const buildStatusPill = (status) => {
  const classes = {
    new: "status-pill status-new",
    confirmed: "status-pill status-confirmed",
    completed: "status-pill status-completed",
    canceled: "status-pill status-canceled",
  };
  return `<span class="${classes[status] || classes.new}">${status}</span>`;
};

const updateBookingStatus = async (id, status) => {
  await request(`/api/bookings/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  renderBookings();
};

const deleteBooking = async (id) => {
  await request(`/api/bookings/${id}`, { method: "DELETE" });
  renderBookings();
};

const openModal = (modal) => {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
};

const closeModal = (modal) => {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
};

const showDetails = (id) => {
  const booking = currentBookings.find((item) => item.id === id);
  if (!booking) return;
  detailsBody.innerHTML = `
    <div class="summary">
      <p><strong>Name:</strong> ${booking.name}</p>
      <p><strong>Email:</strong> ${booking.email}</p>
      <p><strong>Phone:</strong> ${booking.phone}</p>
      <p><strong>Address:</strong> ${booking.address}</p>
      <p><strong>Service:</strong> ${booking.cleaning_type} (${booking.frequency})</p>
      <p><strong>Home:</strong> ${booking.bedrooms} bed / ${booking.bathrooms} bath</p>
      <p><strong>Date & time:</strong> ${booking.date} at ${booking.time}</p>
      <p><strong>Add-ons:</strong> ${booking.addons}</p>
      <p><strong>Notes:</strong> ${booking.notes}</p>
      <p><strong>Status:</strong> ${booking.status}</p>
    </div>
  `;
  openModal(detailsModal);
};

adminRows?.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest(".admin-row");
  if (!row) return;
  const id = row.dataset.id;
  const action = button.dataset.action;
  if (action === "delete") return deleteBooking(id);
  if (action === "details") return showDetails(id);
  if (action === "confirm") return updateBookingStatus(id, "confirmed");
  if (action === "complete") return updateBookingStatus(id, "completed");
  if (action === "cancel") return updateBookingStatus(id, "canceled");
});

adminStatusFilter?.addEventListener("change", renderBookings);
adminSearch?.addEventListener("input", renderBookings);

adminExport?.addEventListener("click", async () => {
  const bookings = await loadBookings();
  if (!bookings.length) {
    alert("No bookings to export yet.");
    return;
  }
  const header = [
    "name",
    "email",
    "phone",
    "address",
    "bedrooms",
    "bathrooms",
    "cleaning_type",
    "frequency",
    "date",
    "time",
    "addons",
    "notes",
    "status",
  ];
  const rows = bookings.map((booking) =>
    header.map((key) => `"${String(booking[key] || "").replace(/"/g, '""')}"`).join(",")
  );
  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "brightnest-bookings.csv";
  link.click();
  URL.revokeObjectURL(url);
});

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.textContent = "";
  const formData = new FormData(loginForm);
  try {
    await request("/api/login", {
      method: "POST",
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
    });
    showAdmin();
    await renderBookings();
    await loadGallery();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

adminLogout?.addEventListener("click", async () => {
  await request("/api/logout", { method: "POST" });
  showLogin();
});

const loadGallery = async () => {
  const items = await fetch("/api/gallery").then((res) => res.json());
  if (!items.length) {
    adminGallery.innerHTML = `<p class="muted">No gallery items yet.</p>`;
    return;
  }
  adminGallery.innerHTML = items
    .map(
      (item) => `
        <figure>
          <img src="${item.url}" alt="${item.caption || "Gallery image"}" />
          <figcaption>${item.caption || "Untitled"}</figcaption>
          <button class="ghost" data-delete-gallery="${item.id}">Delete</button>
        </figure>
      `
    )
    .join("");
};

adminGallery?.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-delete-gallery]");
  if (!button) return;
  const id = button.dataset.deleteGallery;
  await request(`/api/gallery/${id}`, { method: "DELETE" });
  loadGallery();
});

galleryForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(galleryForm);
  galleryMessage.textContent = "";
  try {
    const response = await fetch("/api/gallery", {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || "Upload failed");
    }
    galleryMessage.textContent = "Upload successful.";
    galleryForm.reset();
    loadGallery();
  } catch (error) {
    galleryMessage.textContent = error.message;
  }
});

document.querySelectorAll("[data-close-details]").forEach((button) => {
  button.addEventListener("click", () => closeModal(detailsModal));
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal(detailsModal);
});

const init = async () => {
  try {
    await loadBookings();
    showAdmin();
    await renderBookings();
    await loadGallery();
  } catch (error) {
    showLogin();
  }
};

init();
