const express = require("express");
const path = require("path");
const { GetTasks, FindTask, AddTask, SetCompleted } = require("./tasks");
const { GetContacts, CreateContact, UpdateContact, DeleteContact } = require("./contacts");

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const MAX_PAGE = 1000000;
const PHONE_PATTERN = /^[\d\s+()-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ParseId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function ParsePositiveInt(value, fallback) {
    if (value === undefined) {
        return fallback;
    }
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
        return null;
    }
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 1 ? number : null;
}

function ParseOptionalText(value, label, pattern) {
    if (value === undefined || value === null) {
        return { value: "" };
    }
    if (typeof value !== "string") {
        return { error: `Поле ${label} должно быть строкой` };
    }
    const text = value.trim();
    if (text && !pattern.test(text)) {
        return { error: `Поле ${label} имеет неверный формат` };
    }
    return { value: text };
}

function ParseContactBody(body) {
    const source = body ?? {};
    const name = typeof source.name === "string" ? source.name.trim() : "";
    if (!name) {
        return { error: "Поле name обязательно" };
    }
    const phone = ParseOptionalText(source.phone, "phone", PHONE_PATTERN);
    if (phone.error) {
        return { error: phone.error };
    }
    const email = ParseOptionalText(source.email, "email", EMAIL_PATTERN);
    if (email.error) {
        return { error: email.error };
    }
    return { value: { name, phone: phone.value, email: email.value } };
}

app.use(express.json());

app.get("/", (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.get("/about", (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "about.html"));
});

app.use(express.static(PUBLIC_DIR));

app.get("/api/status", (req, res) => {
    res.json({
        status: "ok",
        uptime: Math.round(process.uptime()),
        time: new Date().toISOString(),
        tasks: GetTasks().length
    });
});

app.get("/api/tasks", (req, res) => {
    const { completed } = req.query;

    if (completed === undefined) {
        return res.json(GetTasks());
    }
    if (completed !== "true" && completed !== "false") {
        return res.status(400).json({ error: "Параметр completed должен быть true или false" });
    }
    res.json(GetTasks(completed === "true"));
});

app.get("/api/tasks/:id", (req, res) => {
    const id = ParseId(req.params.id);
    if (id === null) {
        return res.status(400).json({ error: "Некорректный id" });
    }
    const task = FindTask(id);
    if (!task) {
        return res.status(404).json({ error: "Задача не найдена" });
    }
    res.json(task);
});

app.post("/api/tasks", (req, res) => {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    if (!title) {
        return res.status(400).json({ error: "Поле title обязательно" });
    }
    res.status(201).json(AddTask(title));
});

app.patch("/api/tasks/:id", (req, res) => {
    const id = ParseId(req.params.id);
    if (id === null) {
        return res.status(400).json({ error: "Некорректный id" });
    }
    if (typeof req.body?.completed !== "boolean") {
        return res.status(400).json({ error: "Поле completed должно быть true или false" });
    }
    const task = SetCompleted(id, req.body.completed);
    if (!task) {
        return res.status(404).json({ error: "Задача не найдена" });
    }
    res.json(task);
});

app.get("/api/contacts", (req, res) => {
    const { q } = req.query;
    if (q !== undefined && typeof q !== "string") {
        return res.status(400).json({ error: "Параметр q должен быть строкой" });
    }
    const page = ParsePositiveInt(req.query.page, 1);
    if (page === null || page > MAX_PAGE) {
        return res.status(400).json({ error: `Параметр page должен быть целым числом от 1 до ${MAX_PAGE}` });
    }
    const requestedLimit = ParsePositiveInt(req.query.limit, DEFAULT_LIMIT);
    if (requestedLimit === null) {
        return res.status(400).json({ error: "Параметр limit должен быть целым числом не меньше 1" });
    }
    const limit = Math.min(requestedLimit, MAX_LIMIT);

    const { total, data } = GetContacts({ q: q ? q.trim() : "", page, limit });
    res.json({ total, page, limit, pages: Math.max(1, Math.ceil(total / limit)), data });
});

app.post("/api/contacts", (req, res) => {
    const parsed = ParseContactBody(req.body);
    if (parsed.error) {
        return res.status(400).json({ error: parsed.error });
    }
    res.status(201).json(CreateContact(parsed.value));
});

app.put("/api/contacts/:id", (req, res) => {
    const id = ParseId(req.params.id);
    if (id === null) {
        return res.status(400).json({ error: "Некорректный id" });
    }
    const parsed = ParseContactBody(req.body);
    if (parsed.error) {
        return res.status(400).json({ error: parsed.error });
    }
    const contact = UpdateContact(id, parsed.value);
    if (!contact) {
        return res.status(404).json({ error: "Контакт не найден" });
    }
    res.json(contact);
});

app.delete("/api/contacts/:id", (req, res) => {
    const id = ParseId(req.params.id);
    if (id === null) {
        return res.status(400).json({ error: "Некорректный id" });
    }
    if (!DeleteContact(id)) {
        return res.status(404).json({ error: "Контакт не найден" });
    }
    res.status(204).end();
});

app.use("/api", (req, res) => {
    res.status(404).json({ error: "Маршрут не найден" });
});

app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Некорректный JSON" });
    }
    console.error(err);
    res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});
