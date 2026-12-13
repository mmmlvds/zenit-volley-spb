"use strict";

const root = document.documentElement;
const theme = document.querySelector(".theme");
const menu = document.querySelector(".menu");
const nav = document.querySelector("#nav");

function readPreference(key) {
  try {
    return localStorage.getItem("zenit-" + key);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem("zenit-" + key, value);
  } catch {
    // The preference still works on the current page.
  }
}

function applyTheme(value) {
  const light = value === "light";
  root.dataset.theme = light ? "light" : "dark";
  theme.textContent = light ? "☾" : "☼";
  theme.setAttribute("aria-pressed", String(light));
}

applyTheme(readPreference("theme"));
theme.addEventListener("click", () => {
  const value = root.dataset.theme === "light" ? "dark" : "light";
  applyTheme(value);
  savePreference("theme", value);
});

function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

const quizStatus = document.querySelector("#quiz-status");
document.querySelectorAll("[data-answer]").forEach((button) => {
  button.addEventListener("click", () => {
    quizStatus.textContent = button.dataset.answer === "yes"
      ? "Верно! «Зенит» вышел в финал уже в дебютном сезоне."
      : "Попробуй ещё раз. Подсказка: медали пришли в первый сезон клуба.";
  });
});

const search = document.querySelector("#search");
if (search) {
  const select = document.querySelector("#filter");
  const results = [...document.querySelectorAll(".achievement")];
  const count = document.querySelector("#result-count");
  function filterResults() {
    const query = search.value.trim().toLocaleLowerCase("ru");
    let visible = 0;
    for (const result of results) {
      const inCategory = select.value === "all" || result.dataset.kind === select.value;
      const matches = result.textContent.toLocaleLowerCase("ru").includes(query);
      result.hidden = !(inCategory && matches);
      if (!result.hidden) visible += 1;
    }
    count.textContent = visible ? "Найдено записей: " + visible : "Ничего не найдено. Измените запрос или выберите другой турнир.";
  }
  search.addEventListener("input", filterResults);
  select.addEventListener("change", filterResults);
  filterResults();
}

const slideImage = document.querySelector("#slide-image");
if (slideImage) {
  const thumbs = [...document.querySelectorAll("[data-slide]")];
  const label = document.querySelector("#slide-label");
  const dialog = document.querySelector("#lightbox");
  const large = document.querySelector("#large-image");
  let index = 0;

  function showSlide(nextIndex) {
    index = (nextIndex + thumbs.length) % thumbs.length;
    const active = thumbs[index];
    slideImage.src = active.dataset.src;
    slideImage.alt = active.dataset.alt;
    label.textContent = (index + 1) + " / " + thumbs.length;
    thumbs.forEach((thumb, position) => thumb.setAttribute("aria-pressed", String(position === index)));
  }
  document.querySelector("#prev").addEventListener("click", () => showSlide(index - 1));
  document.querySelector("#next").addEventListener("click", () => showSlide(index + 1));
  thumbs.forEach((thumb, position) => thumb.addEventListener("click", () => showSlide(position)));
  document.querySelector(".gallery").addEventListener("keydown", (event) => {
    if (dialog.open || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    showSlide(index + (event.key === "ArrowRight" ? 1 : -1));
  });
  document.querySelector("#enlarge").addEventListener("click", () => {
    large.src = slideImage.src;
    large.alt = slideImage.alt;
    dialog.showModal();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

const scale = document.querySelector("#scale");
const accent = document.querySelector("#accent");
const savedScale = readPreference("scale");
const savedAccent = readPreference("accent");

function setScale(value) {
  root.style.setProperty("--scale", value + "%");
  const output = document.querySelector("#scale-value");
  if (output) output.value = value + "%";
}

if (/^(90|95|100|105|110|115|120)$/.test(savedScale || "")) {
  setScale(savedScale);
  if (scale) scale.value = savedScale;
}
if (/^#[\da-f]{6}$/i.test(savedAccent || "")) {
  root.style.setProperty("--accent", savedAccent);
  if (accent) accent.value = savedAccent;
}
if (scale && accent) {
  scale.addEventListener("input", () => {
    setScale(scale.value);
    savePreference("scale", scale.value);
  });
  accent.addEventListener("input", () => {
    root.style.setProperty("--accent", accent.value);
    savePreference("accent", accent.value);
  });
  document.querySelector("#reset-style").addEventListener("click", () => {
    scale.value = "100";
    accent.value = "#407cff";
    scale.dispatchEvent(new Event("input"));
    accent.dispatchEvent(new Event("input"));
  });
}

const feedback = document.querySelector("#feedback");
if (feedback) {
  const status = document.querySelector("#form-status");
  const preview = document.querySelector("#preview");
  const fields = [...feedback.querySelectorAll("input:not([type=radio]), select, textarea")];

  function errorFor(field) {
    const value = field.value.trim();
    if (field.validity.valueMissing || (field.required && !value)) {
      return field.type === "checkbox" ? "Подтвердите проверку данных." : "Заполните это поле.";
    }
    if (field.name === "name" && value.length < 2) return "Введите минимум два символа.";
    if (field.name === "email" && field.validity.typeMismatch) return "Введите адрес в формате name@example.com.";
    if (field.name === "phone") {
      const digits = value.replace(/\D/g, "");
      if (field.validity.patternMismatch || digits.length < 10 || digits.length > 15) {
        return "Введите от 10 до 15 цифр номера телефона.";
      }
    }
    if (field.name === "message" && value.length < 10) return "Напишите хотя бы 10 символов.";
    if (field.name === "attachment" && field.files.length) {
      const file = field.files[0];
      if (!/\.(jpe?g|png|pdf)$/i.test(file.name)) return "Выберите файл JPG, PNG или PDF.";
      if (file.size > 5 * 1024 * 1024) return "Файл должен быть не больше 5 МБ.";
    }
    return field.validity.valid ? "" : "Проверьте значение поля.";
  }

  function showFieldError(field, message) {
    const id = "error-" + field.name;
    document.getElementById(id)?.remove();
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
    if (!message) return;
    const hint = document.createElement("span");
    hint.className = "error";
    hint.id = id;
    hint.textContent = message;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", id);
    field.closest("label").after(hint);
  }

  function refreshField(event) {
    const field = event.target;
    if (field.hasAttribute("aria-invalid")) showFieldError(field, errorFor(field));
    preview.hidden = true;
    status.textContent = "";
  }

  feedback.addEventListener("input", refreshField);
  feedback.addEventListener("change", refreshField);
  feedback.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => {
      const message = errorFor(field);
      showFieldError(field, message);
      return Boolean(message);
    });
    preview.hidden = true;
    if (invalid.length) {
      status.textContent = "Проверьте отмеченные поля.";
      invalid[0].focus();
      return;
    }
    const data = new FormData(feedback);
    const lines = [
      "Тема: " + data.get("topic"),
      "Имя: " + data.get("name").trim(),
      "Почта: " + data.get("email"),
      "Телефон: " + data.get("phone"),
      "Способ связи: " + data.get("reply")
    ];
    if (data.get("date")) lines.push("Удобная дата: " + data.get("date"));
    if (data.get("attachment")?.name) lines.push("Вложение для добавления вручную: " + data.get("attachment").name);
    lines.push("", data.get("message").trim());
    preview.textContent = lines.join("\n");
    preview.hidden = false;
    status.textContent = "Поля проверены. Ниже показано превью обращения.";
  });
}
