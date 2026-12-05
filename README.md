# Лабораторная работа №7. Работа с базой данных (SQLite) и CRUD-операции

## Цель

Изучить основы работы с реляционными базами данных, выполнить CRUD-операции над таблицей SQLite и интегрировать их с маршрутами Express.

## Описание

Сайт из лабораторной работы №6 (сервер на Express, папка `public`, PWA) дополнен базой данных SQLite и разделом «Контакты». Данные контактов хранятся в файле `data/contacts.db` и не пропадают при перезапуске сервера. Работа с базой вынесена в отдельный модуль `contacts.js`, маршруты находятся в `server.js`.

Реализованные функции:

* создана база данных SQLite и таблица `contacts` с полями `id`, `name`, `phone`, `email`; файл базы и таблица создаются автоматически при первом запуске сервера;
* написаны функции для создания, чтения, обновления и удаления записей (`CreateContact`, `GetContacts`, `UpdateContact`, `DeleteContact`);
* функции интегрированы в маршруты Express `GET`, `POST`, `PUT` и `DELETE` по адресу `/api/contacts`;
* маршрут `GET /api/contacts` поддерживает поиск `?q=Alex` по имени, телефону и email (оператор `LIKE`, регистр не учитывается, в том числе для кириллицы);
* маршрут `GET /api/contacts` поддерживает пагинацию `?page=2&limit=10`; по умолчанию `page=1`, `limit=10`, максимальный `limit` равен 100;
* в ответ на `GET` добавлено поле `total` — общее число контактов, подходящих под поисковый запрос (без учёта пагинации; без `q` это число всех контактов);
* отрицательный или нулевой `limit`, а также нечисловые значения `page` и `limit` возвращают `400`;
* при создании и изменении проверяются данные: `name` обязателен, `phone` может содержать только цифры, пробелы и символы `+ ( ) -`, `email` должен иметь вид `имя@домен.зона`; при ошибке возвращается `400`;
* изменение и удаление несуществующего контакта возвращает `404`;
* запросы к базе выполняются с параметрами (именованные плейсхолдеры), поэтому подстановка SQL-кода невозможна; символы `%` и `_` в поисковой строке экранируются;
* на странице добавлен раздел «Контакты»: форма добавления и редактирования, поиск, список по 5 контактов, кнопки «Изменить» и «Удалить», переключение страниц;
* ранее реализованные маршруты `/`, `/about`, `/api/status`, `/api/tasks` и PWA (manifest, service worker) сохранены; версия кеша service worker повышена до `recipe-blog-v2`.

## Вариант работы

**Вариант 8.** Тема «Контакты» (поиск и пагинация).

Сущность: `contacts`. Поля: `id`, `name`, `phone`, `email`.

Маршруты: `GET /api/contacts`, `POST /api/contacts`, `PUT /api/contacts/:id`, `DELETE /api/contacts/:id`.

Логика:
* query `?q=Alex` ищет по имени, телефону и email (`LIKE`);
* query `?page=2&limit=10` включает пагинацию;
* `GET` возвращает `total` — общее число контактов.

Формат ответа `GET`:

```json
{
  "total": 12,
  "page": 2,
  "limit": 5,
  "pages": 3,
  "data": [{ "id": 6, "name": "Alex Smith", "phone": "+7 (913) 111-22-33", "email": "alex@mail.ru" }]
}
```

Ошибки: отрицательный `limit` → `400`.

## Использованные технологии

* Node.js и npm
* SQLite через встроенный модуль `node:sqlite` (`DatabaseSync`, подготовленные запросы, пользовательская SQL-функция)
* SQL: `CREATE TABLE`, `INSERT`, `SELECT`, `UPDATE`, `DELETE`, `LIKE ... ESCAPE`, `COUNT`, `LIMIT` и `OFFSET`
* Express (маршруты `get`, `post`, `put`, `delete`, `express.json()`, `express.static()`, обработка ошибок)
* JSON API, коды ответов 200, 201, 204, 400 и 404
* Query-параметры (`req.query`) и параметры пути (`req.params`)
* Fetch API, DOM
* Service Worker и Cache API
* HTML5, CSS3, JavaScript

## Запуск проекта

1. Установить [Node.js](https://nodejs.org/) версии **22.13 или новее** (проверить: `node -v`). Модуль `node:sqlite` встроен в Node.js, отдельно устанавливать базу данных не нужно.
2. Положить аватар в `public/images/avatar.png`.
3. В папке проекта установить зависимости (будет установлен только Express):
```bash
npm install
```
4. Запустить сервер:
```bash
npm start
```
5. Открыть в браузере http://localhost:3000.

При запуске Node.js выводит предупреждение `ExperimentalWarning: SQLite is an experimental feature` — это нормально. Чтобы очистить базу, нужно остановить сервер и удалить файл `data/contacts.db`.

## Проверка API

* Получить список контактов (первая страница, 10 записей):
```bash
curl http://localhost:3000/api/contacts
```
* Добавить контакт:
```bash
curl -X POST http://localhost:3000/api/contacts -H "Content-Type: application/json" -d "{\"name\": \"Alex Smith\", \"phone\": \"+7 913 111-22-33\", \"email\": \"alex@mail.ru\"}"
```
* Поиск по имени, телефону или email:
```bash
curl "http://localhost:3000/api/contacts?q=Alex"
```
* Пагинация (вторая страница по 5 записей):
```bash
curl "http://localhost:3000/api/contacts?page=2&limit=5"
```
* Поиск вместе с пагинацией:
```bash
curl "http://localhost:3000/api/contacts?q=Alex&page=1&limit=5"
```
* Проверка ошибки (отрицательный `limit` → `400 Bad Request`):
```bash
curl "http://localhost:3000/api/contacts?limit=-1"
```
* Изменить контакт (подставить id нужного контакта):
```bash
curl -X PUT http://localhost:3000/api/contacts/1 -H "Content-Type: application/json" -d "{\"name\": \"Alex Updated\", \"phone\": \"111\", \"email\": \"new@mail.ru\"}"
```
* Проверка ошибки (контакт без имени → `400 Bad Request`):
```bash
curl -X POST http://localhost:3000/api/contacts -H "Content-Type: application/json" -d "{\"phone\": \"111\"}"
```
* Удалить контакт (ответ `204 No Content`):
```bash
curl -X DELETE http://localhost:3000/api/contacts/1
```
* Проверка ошибки (удаление несуществующего контакта → `404 Not Found`):
```bash
curl -X DELETE http://localhost:3000/api/contacts/999
```
