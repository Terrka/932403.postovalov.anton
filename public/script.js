const userName = prompt("Введите ваше имя:", "Гость");
if (userName) {
    alert(`Приветствуем вас, ${userName}! Давайте проанализируем калорийность вашего рациона.`);
}

const calories =[500,300,200,300,1800]; 

function FindMax(arr) {
    if (arr.length === 0) return 0;
    let max = arr[0];
    for (let i = 1; i < arr.length; i++) {
        if (arr[i] > max) {
            max = arr[i];
        }
    }
    return max;
}

function FilterCalories(arr, threshold) {
    const filtered = [];
    for (let i = 0; i < arr.length; i++) {
        if (arr[i] > threshold) {
            filtered.push(arr[i]);
        }
    }
    return filtered;
}

function CalculateSum(arr) {
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
        sum += arr[i];
    }
    return sum;
}

let lowCalorieCount = 0;
let lowCalorieSum = 0;

for (let i = 0; i < calories.length; i++) {
    if (calories[i] <= 300) {
        lowCalorieCount++;
        lowCalorieSum += calories[i];
    }
}

const totalSum = CalculateSum(calories);
const highCalorieDishes = FilterCalories(calories, 600); 
const highCalorieSum = CalculateSum(highCalorieDishes);

const lowCalorieShare = calories.length > 0 ? ((lowCalorieCount / calories.length) * 100).toFixed(1) : 0;

alert(`Суммарная калорийность – ${totalSum} ккал, из них ${highCalorieSum} ккал – в высококалорийных блюдах.`);

console.log(`Количество низкокалорийных блюд (≤ 300 ккал): ${lowCalorieCount} шт.`);
console.log(`Доля низкокалорийных блюд: ${lowCalorieShare}% от общего рациона.`);
console.log(`Максимальная калорийность среди блюд: ${FindMax(calories)} ккал.`);

if (totalSum > 3000) {
    console.log("Такой рацион лучше распределить на 2 дня");
}

const STORAGE_KEY = "recipeBlogState";

let state = {
    recipes: [], 
    theme: "light",
    recipesHidden: false
};

function GetElementSafe(id) {
    const el = document.getElementById(id);
    if (!el) {
        console.error(`Ошибка: элемент с id="${id}" не найден на странице.`);
    }
    return el;
}

function QueryOneSafe(selector) {
    const el = document.querySelector(selector);
    if (!el) {
        console.error(`Ошибка: элемент "${selector}" не найден.`);
    }
    return el;
}

const addBtn = GetElementSafe("add-recipe");
const removeLastBtn = GetElementSafe("remove-last");
const toggleRecipesBtn = GetElementSafe("toggle-recipes");
const themeBtn = GetElementSafe("theme-toggle");
const recipesBlock = GetElementSafe("recipes-block");
const recipesList = GetElementSafe("recipes-list");
const statusEl = QueryOneSafe("#my-recipes .recipes-status");

function ShowStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.classList.toggle("error", isError);
}

function SaveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
        console.error("Не удалось сохранить состояние:", e);
    }
}

function LoadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.recipes)) {
            state.recipes = parsed.recipes.filter(
                r => r && typeof r.title === "string" && Array.isArray(r.ingredients)
            );
        }
        if (parsed.theme === "dark" || parsed.theme === "light") {
            state.theme = parsed.theme;
        }
        state.recipesHidden = parsed.recipesHidden === true;
    } catch (e) {
        console.error("Не удалось прочитать сохранённое состояние:", e);
    }
}

function CreateRecipeCard(recipe, index) {
    const card = document.createElement("article");
    card.classList.add("recipe-card");
    card.setAttribute("data-index", index);

    const title = document.createElement("h3");
    title.textContent = recipe.title;

    const ul = document.createElement("ul");
    recipe.ingredients.forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        ul.appendChild(li);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Удалить";
    deleteBtn.setAttribute("aria-label", `Удалить рецепт «${recipe.title}»`);
    deleteBtn.addEventListener("click", () => DeleteRecipe(index));

    card.append(title, ul, deleteBtn);
    return card;
}

function RenderRecipes() {
    if (!recipesList) return;
    recipesList.innerHTML = "";
    state.recipes.forEach((recipe, i) => {
        recipesList.appendChild(CreateRecipeCard(recipe, i));
    });

    const cards = document.querySelectorAll("#recipes-list .recipe-card");
    if (cards.length === 0) {
        ShowStatus("Пока нет рецептов. Нажмите «Добавить рецепт».");
    } else {
        ShowStatus(`Рецептов: ${cards.length}`);
    }
}

function AddRecipe() {
    if (!recipesList) {
        alert("Невозможно добавить рецепт: контейнер списка не найден.");
        return;
    }

    const titleInput = prompt("Введите название рецепта:");
    if (titleInput === null) return;
    const title = titleInput.trim();
    if (!title) {
        ShowStatus("Название не может быть пустым.", true);
        return;
    }

    const ingInput = prompt("Введите ингредиенты через запятую (например: лапша, яйца, чеснок):");
    if (ingInput === null) return;
    const ingredients = ingInput
        .split(",")
        .map(s => s.trim())
        .filter(s => s.length > 0);
    if (ingredients.length === 0) {
        ShowStatus("Укажите хотя бы один ингредиент.", true);
        return;
    }

    state.recipes.push({ title, ingredients });
    SaveState();
    RenderRecipes();

    const newCard = QueryOneSafe("#recipes-list .recipe-card:last-child");
    if (newCard) {
        newCard.classList.add("highlight");
        setTimeout(() => newCard.classList.remove("highlight"), 1500);
    }
}

function DeleteRecipe(index) {
    if (index < 0 || index >= state.recipes.length) {
        ShowStatus("Не удалось удалить: рецепт не найден.", true);
        return;
    }
    state.recipes.splice(index, 1);
    SaveState();
    RenderRecipes();
}

function RemoveLastRecipe() {
    if (!recipesList) return;
    const lastCard = QueryOneSafe("#recipes-list .recipe-card:last-child");
    if (!lastCard || state.recipes.length === 0) {
        ShowStatus("Удалять нечего: список рецептов пуст.", true);
        return;
    }
    state.recipes.pop();
    lastCard.remove();
    SaveState();
    RenderRecipes();
}

function ApplyTheme() {
    document.body.classList.toggle("dark-theme", state.theme === "dark");
    if (themeBtn) {
        themeBtn.textContent = state.theme === "dark" ? "☀️ Светлая тема" : "🌙 Тёмная тема";
        themeBtn.setAttribute("aria-pressed", String(state.theme === "dark"));
    }
}

function ToggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    ApplyTheme();
    SaveState();
}

function ApplyRecipesVisibility() {
    if (recipesBlock) {
        recipesBlock.classList.toggle("hidden", state.recipesHidden);
    }
    if (toggleRecipesBtn) {
        toggleRecipesBtn.textContent = state.recipesHidden ? "Показать рецепты" : "Скрыть рецепты";
        toggleRecipesBtn.setAttribute("aria-expanded", String(!state.recipesHidden));
    }
}

function ToggleRecipesBlock() {
    state.recipesHidden = !state.recipesHidden;
    ApplyRecipesVisibility();
    SaveState();
}

if (addBtn) addBtn.addEventListener("click", AddRecipe);
if (removeLastBtn) removeLastBtn.addEventListener("click", RemoveLastRecipe);
if (toggleRecipesBtn) toggleRecipesBtn.addEventListener("click", ToggleRecipesBlock);
if (themeBtn) themeBtn.addEventListener("click", ToggleTheme);

LoadState();
ApplyTheme();
ApplyRecipesVisibility();
RenderRecipes();

const taskForm = GetElementSafe("task-form");
const taskTitleInput = GetElementSafe("task-title");
const taskFilter = GetElementSafe("task-filter");
const tasksList = GetElementSafe("tasks-list");
const tasksStatus = GetElementSafe("tasks-status");

function ShowTasksStatus(message, isError = false) {
    if (!tasksStatus) return;
    tasksStatus.textContent = message;
    tasksStatus.classList.toggle("error", isError);
}

async function RequestJson(url, options) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(data && data.error ? data.error : `Ошибка сервера: ${response.status}`);
    }
    return data;
}

function ShowRequestError(error) {
    ShowTasksStatus(error instanceof TypeError ? "Нет связи с сервером" : error.message, true);
}

function CreateTaskItem(task) {
    const item = document.createElement("li");
    item.classList.add("task-item");

    const label = document.createElement("label");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => ToggleTask(task.id, checkbox.checked));

    const title = document.createElement("span");
    title.textContent = task.title;
    title.classList.toggle("done", task.completed);

    label.append(checkbox, title);
    item.appendChild(label);
    return item;
}

function RenderTasks(tasks) {
    if (!tasksList) return;
    tasksList.innerHTML = "";
    tasks.forEach(task => tasksList.appendChild(CreateTaskItem(task)));

    if (tasks.length > 0) {
        ShowTasksStatus(`Задач: ${tasks.length}`);
    } else if (taskFilter && taskFilter.checked) {
        ShowTasksStatus("Завершённых задач нет.");
    } else {
        ShowTasksStatus("Пока нет задач. Добавьте первую.");
    }
}

async function LoadTasks() {
    if (!tasksList) return;
    const onlyCompleted = taskFilter && taskFilter.checked;
    const url = onlyCompleted ? "/api/tasks?completed=true" : "/api/tasks";
    try {
        RenderTasks(await RequestJson(url));
    } catch (error) {
        ShowRequestError(error);
    }
}

async function SubmitTask(event) {
    event.preventDefault();
    if (!taskTitleInput) return;
    const title = taskTitleInput.value.trim();
    if (!title) {
        ShowTasksStatus("Введите название задачи.", true);
        return;
    }
    try {
        await RequestJson("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title })
        });
        taskTitleInput.value = "";
        await LoadTasks();
    } catch (error) {
        ShowRequestError(error);
    }
}

async function ToggleTask(id, completed) {
    try {
        await RequestJson(`/api/tasks/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ completed })
        });
        await LoadTasks();
    } catch (error) {
        ShowRequestError(error);
        await LoadTasks();
    }
}

function RegisterServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        console.error("Service worker не поддерживается этим браузером.");
        return;
    }
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(error => {
            console.error("Не удалось зарегистрировать service worker:", error);
        });
    });
}

if (taskForm) taskForm.addEventListener("submit", SubmitTask);
if (taskFilter) taskFilter.addEventListener("change", LoadTasks);

LoadTasks();
RegisterServiceWorker();

const CONTACTS_PER_PAGE = 5;
const SEARCH_DELAY = 300;

const contactForm = GetElementSafe("contact-form");
const contactNameInput = GetElementSafe("contact-name");
const contactPhoneInput = GetElementSafe("contact-phone");
const contactEmailInput = GetElementSafe("contact-email");
const contactSubmitBtn = GetElementSafe("contact-submit");
const contactCancelBtn = GetElementSafe("contact-cancel");
const contactSearchInput = GetElementSafe("contact-search");
const contactsList = GetElementSafe("contacts-list");
const contactsStatus = GetElementSafe("contacts-status");
const contactsPrevBtn = GetElementSafe("contacts-prev");
const contactsNextBtn = GetElementSafe("contacts-next");
const contactsPageLabel = GetElementSafe("contacts-page");

const contactsState = { page: 1, pages: 1, query: "", editingId: null };
let searchTimer = null;

function ShowContactsStatus(message, isError = false) {
    if (!contactsStatus) return;
    contactsStatus.textContent = message;
    contactsStatus.classList.toggle("error", isError);
}

function ShowContactsError(error) {
    ShowContactsStatus(error instanceof TypeError ? "Нет связи с сервером" : error.message, true);
}

function BuildContactsUrl() {
    const params = new URLSearchParams({ page: contactsState.page, limit: CONTACTS_PER_PAGE });
    if (contactsState.query) {
        params.set("q", contactsState.query);
    }
    return `/api/contacts?${params}`;
}

function CreateContactItem(contact) {
    const item = document.createElement("li");
    item.classList.add("contact-item");

    const info = document.createElement("div");
    info.classList.add("contact-info");

    const name = document.createElement("strong");
    name.textContent = contact.name;
    info.appendChild(name);

    const details = [contact.phone, contact.email].filter(Boolean).join(" · ");
    if (details) {
        const detailsEl = document.createElement("span");
        detailsEl.textContent = details;
        info.appendChild(detailsEl);
    }

    const buttons = document.createElement("div");
    buttons.classList.add("contact-buttons");

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Изменить";
    editBtn.setAttribute("aria-label", `Изменить контакт «${contact.name}»`);
    editBtn.addEventListener("click", () => StartEditContact(contact));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Удалить";
    deleteBtn.setAttribute("aria-label", `Удалить контакт «${contact.name}»`);
    deleteBtn.addEventListener("click", () => RemoveContact(contact));

    buttons.append(editBtn, deleteBtn);
    item.append(info, buttons);
    return item;
}

function RenderContacts({ data, total, page, pages }) {
    if (!contactsList) return;
    contactsList.innerHTML = "";
    data.forEach(contact => contactsList.appendChild(CreateContactItem(contact)));

    if (total === 0) {
        ShowContactsStatus(contactsState.query ? "Ничего не найдено." : "Контактов пока нет. Добавьте первый.");
    } else if (contactsState.query) {
        ShowContactsStatus(`Найдено контактов: ${total}`);
    } else {
        ShowContactsStatus(`Всего контактов: ${total}`);
    }

    if (contactsPageLabel) contactsPageLabel.textContent = `Страница ${page} из ${pages}`;
    if (contactsPrevBtn) contactsPrevBtn.disabled = page <= 1;
    if (contactsNextBtn) contactsNextBtn.disabled = page >= pages;
}

async function LoadContacts() {
    if (!contactsList) return;
    try {
        const result = await RequestJson(BuildContactsUrl());
        if (result.data.length === 0 && result.page > 1) {
            contactsState.page = result.pages;
            await LoadContacts();
            return;
        }
        contactsState.page = result.page;
        contactsState.pages = result.pages;
        RenderContacts(result);
    } catch (error) {
        ShowContactsError(error);
    }
}

function ResetContactForm() {
    contactsState.editingId = null;
    if (contactForm) contactForm.reset();
    if (contactSubmitBtn) contactSubmitBtn.textContent = "Добавить контакт";
    if (contactCancelBtn) contactCancelBtn.classList.add("hidden");
}

function StartEditContact(contact) {
    if (!contactNameInput || !contactPhoneInput || !contactEmailInput) return;
    contactsState.editingId = contact.id;
    contactNameInput.value = contact.name;
    contactPhoneInput.value = contact.phone;
    contactEmailInput.value = contact.email;
    if (contactSubmitBtn) contactSubmitBtn.textContent = "Сохранить";
    if (contactCancelBtn) contactCancelBtn.classList.remove("hidden");
    contactNameInput.focus();
}

async function SubmitContact(event) {
    event.preventDefault();
    if (!contactNameInput || !contactPhoneInput || !contactEmailInput) return;

    const payload = {
        name: contactNameInput.value.trim(),
        phone: contactPhoneInput.value.trim(),
        email: contactEmailInput.value.trim()
    };
    if (!payload.name) {
        ShowContactsStatus("Введите имя контакта.", true);
        return;
    }

    const isEditing = contactsState.editingId !== null;
    const url = isEditing ? `/api/contacts/${contactsState.editingId}` : "/api/contacts";
    try {
        await RequestJson(url, {
            method: isEditing ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        ResetContactForm();
        await LoadContacts();
    } catch (error) {
        ShowContactsError(error);
    }
}

async function RemoveContact(contact) {
    if (!confirm(`Удалить контакт «${contact.name}»?`)) return;
    try {
        await RequestJson(`/api/contacts/${contact.id}`, { method: "DELETE" });
        if (contactsState.editingId === contact.id) ResetContactForm();
        await LoadContacts();
    } catch (error) {
        ShowContactsError(error);
    }
}

function HandleSearchInput() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        contactsState.query = contactSearchInput.value.trim();
        contactsState.page = 1;
        LoadContacts();
    }, SEARCH_DELAY);
}

function GoToPage(page) {
    if (page < 1 || page > contactsState.pages) return;
    contactsState.page = page;
    LoadContacts();
}

if (contactForm) contactForm.addEventListener("submit", SubmitContact);
if (contactCancelBtn) contactCancelBtn.addEventListener("click", ResetContactForm);
if (contactSearchInput) contactSearchInput.addEventListener("input", HandleSearchInput);
if (contactsPrevBtn) contactsPrevBtn.addEventListener("click", () => GoToPage(contactsState.page - 1));
if (contactsNextBtn) contactsNextBtn.addEventListener("click", () => GoToPage(contactsState.page + 1));

LoadContacts();