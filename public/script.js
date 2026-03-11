const paymentConfig = {
  deposit: "",
  full: "",
};

const paymentModal = document.getElementById("payment-modal");
const bookingModal = document.getElementById("booking-modal");
const bookingSummary = document.getElementById("booking-summary");
const bookingForm = document.getElementById("booking-form");
const galleryGrid = document.querySelector(".gallery-grid");
const bookingMessage = document.getElementById("booking-message");
const priceTotal = document.getElementById("price-total");

const openModal = (modal) => {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
};

const closeModal = (modal) => {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
};

const scrollToTarget = (selector) => {
  const target = document.querySelector(selector);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

const paymentButtons = document.querySelectorAll("[data-open-payment]");
paymentButtons.forEach((button) => {
  button.addEventListener("click", () => openModal(paymentModal));
});

const payLinks = document.querySelectorAll("[data-pay]");
payLinks.forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.pay;
    const link = paymentConfig[type];
    if (!link) {
      alert("Add your payment link in script.js to enable checkout.");
      return;
    }
    window.location.href = link;
  });
});

const closeButtons = document.querySelectorAll("[data-close-modal]");
closeButtons.forEach((button) => {
  button.addEventListener("click", () => closeModal(paymentModal));
});

const closeBookingButtons = document.querySelectorAll("[data-close-booking]");
closeBookingButtons.forEach((button) => {
  button.addEventListener("click", () => closeModal(bookingModal));
});

const navButtons = document.querySelectorAll("[data-scroll]");
navButtons.forEach((button) => {
  button.addEventListener("click", () => scrollToTarget(button.dataset.scroll));
});

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

const pricing = {
  Residential: { base: 140, perBed: 20, perBath: 25 },
  Office: { base: 180, perBed: 0, perBath: 30 },
  Outdoor: { base: 120, perBed: 0, perBath: 0 },
  Gardening: { base: 110, perBed: 0, perBath: 0 },
};

const addonPricing = {
  "Inside fridge": 25,
  "Inside oven": 25,
  "Interior windows": 30,
  Laundry: 20,
};

const getFormValue = (name) => bookingForm?.querySelector(`[name="${name}"]`)?.value || "";

const calculateTotal = () => {
  if (!bookingForm || !priceTotal) return;
  const service = getFormValue("cleaningType");
  const bedrooms = parseInt(getFormValue("bedrooms"), 10) || 0;
  const bathrooms = parseInt(getFormValue("bathrooms"), 10) || 0;
  const config = pricing[service] || pricing.Residential;
  const addonInputs = bookingForm.querySelectorAll('input[name="addons"]:checked');
  let addonsTotal = 0;
  addonInputs.forEach((input) => {
    addonsTotal += addonPricing[input.value] || 0;
  });
  const total = config.base + bedrooms * config.perBed + bathrooms * config.perBath + addonsTotal;
  priceTotal.textContent = `$${total}`;
};

const serviceButtons = document.querySelectorAll(".service-select");
serviceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const service = button.dataset.service;
    const select = bookingForm.querySelector('[name="cleaningType"]');
    if (select) select.value = service;
    calculateTotal();
    scrollToTarget("#book");
  });
});

const loadGallery = async () => {
  if (!galleryGrid) return;
  try {
    const response = await fetch("/api/gallery");
    const items = await response.json();
    if (!items.length) return;
    galleryGrid.innerHTML = items
      .map(
        (item) => `
        <figure>
          <img src="${item.url}" alt="${item.caption || "Gallery image"}" />
          <figcaption>${item.caption || "Untitled"}</figcaption>
        </figure>
      `
      )
      .join("");
  } catch (error) {
    // Keep default gallery if API not available.
  }
};

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (bookingMessage) bookingMessage.textContent = "";
  const formData = new FormData(bookingForm);
  const addons = formData.getAll("addons");

  const summary = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    bedrooms: formData.get("bedrooms"),
    bathrooms: formData.get("bathrooms"),
    cleaningType: formData.get("cleaningType"),
    frequency: formData.get("frequency"),
    date: formData.get("date"),
    time: formData.get("time"),
    addons: addons.length ? addons : [],
    notes: formData.get("notes") || "None",
  };

  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(summary),
    });

    if (!response.ok) {
      throw new Error("Booking failed");
    }
    if (bookingMessage) {
      bookingMessage.textContent = "Booking sent. We will confirm within 24 hours.";
    }
  } catch (error) {
    if (bookingMessage) {
      bookingMessage.textContent =
        "Unable to submit booking. Make sure the server is running at http://localhost:3000.";
    } else {
      alert("Unable to submit booking right now. Please try again later.");
    }
    return;
  }

  bookingSummary.innerHTML = `
    <div class="summary">
      <p><strong>Name:</strong> ${summary.name}</p>
      <p><strong>Service:</strong> ${summary.cleaningType} (${summary.frequency})</p>
      <p><strong>Home:</strong> ${summary.bedrooms} bed / ${summary.bathrooms} bath</p>
      <p><strong>Date & time:</strong> ${formatDate(summary.date)} at ${summary.time}</p>
      <p><strong>Add-ons:</strong> ${addons.length ? addons.join(", ") : "None"}</p>
      <p><strong>Notes:</strong> ${summary.notes}</p>
    </div>
  `;

  openModal(bookingModal);
  bookingForm.reset();
  calculateTotal();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal(paymentModal);
    closeModal(bookingModal);
  }
});

loadGallery();
calculateTotal();
bookingForm?.addEventListener("change", calculateTotal);
