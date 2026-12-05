const { DatabaseSync } = require("node:sqlite");
const fs = require("fs");
const path = require("path");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data", "contacts.db");

if (DB_PATH !== ":memory:") {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const db = new DatabaseSync(DB_PATH);

db.function("lower_u", { deterministic: true }, value => String(value).toLowerCase());

db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT ''
    )
`);

const SEARCH_CLAUSE = `
    WHERE lower_u(name) LIKE :pattern ESCAPE '\\'
       OR lower_u(phone) LIKE :pattern ESCAPE '\\'
       OR lower_u(email) LIKE :pattern ESCAPE '\\'
`;

function BuildPattern(query) {
    return "%" + query.toLowerCase().replace(/[\\%_]/g, "\\$&") + "%";
}

function GetContact(id) {
    const row = db.prepare("SELECT id, name, phone, email FROM contacts WHERE id = :id").get({ id });
    return row ? { ...row } : null;
}

function GetContacts({ q = "", page = 1, limit = 10 } = {}) {
    const where = q ? SEARCH_CLAUSE : "";
    const filter = q ? { pattern: BuildPattern(q) } : {};

    const { total } = db.prepare(`SELECT COUNT(*) AS total FROM contacts ${where}`).get(filter);

    const rows = db.prepare(`
        SELECT id, name, phone, email
        FROM contacts
        ${where}
        ORDER BY id
        LIMIT :limit OFFSET :offset
    `).all({ ...filter, limit, offset: (page - 1) * limit });

    return { total, data: rows.map(row => ({ ...row })) };
}

function CreateContact({ name, phone, email }) {
    const result = db.prepare(
        "INSERT INTO contacts (name, phone, email) VALUES (:name, :phone, :email)"
    ).run({ name, phone, email });
    return GetContact(Number(result.lastInsertRowid));
}

function UpdateContact(id, { name, phone, email }) {
    const result = db.prepare(
        "UPDATE contacts SET name = :name, phone = :phone, email = :email WHERE id = :id"
    ).run({ id, name, phone, email });
    if (result.changes === 0) {
        return null;
    }
    return GetContact(id);
}

function DeleteContact(id) {
    const result = db.prepare("DELETE FROM contacts WHERE id = :id").run({ id });
    return result.changes > 0;
}

module.exports = { GetContact, GetContacts, CreateContact, UpdateContact, DeleteContact };
