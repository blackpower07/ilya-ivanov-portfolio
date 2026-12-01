/**
 * Заявки с сайта → строка в этой Google-таблице + письмо на почту.
 * Скрипт привязан к таблице: Таблица → Расширения → Apps Script → вставить этот код.
 * Потом: Развернуть → Новое развертывание → Веб-приложение,
 *   «Выполнять как»: Я, «У кого есть доступ»: Все. Ссылку /exec вставить в config.js → formEndpoint.
 */
const NOTIFY_EMAIL = "vonavilya@gmail.com"; // ← куда присылать заявки
const SHEET_NAME = "Заявки";
const HEADERS = ["Дата", "Имя", "Контакт", "Что нужно", "Бюджет", "Сроки", "О проекте", "Язык", "Страница"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (d.website) return json_({ ok: true }); // ловушка для ботов

    const name = clean_(d.name, 80);
    const contact = clean_(d.contact, 120);
    if (name.length < 2 || contact.length < 3) return json_({ ok: false, error: "Не заполнены имя или контакт" });

    const row = [new Date(), name, contact, clean_(d.services, 200), clean_(d.budget, 60),
                 clean_(d.deadline, 60), clean_(d.message, 2000), clean_(d.lang, 5).toUpperCase(), clean_(d.page, 300)];

    const ss = book_();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold"); }
    sh.appendRow(row.map(safeCell_));

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
    const mail = {
      to: NOTIFY_EMAIL,
      subject: "Новая заявка с сайта: " + name,
      body: HEADERS.slice(1).map((h, i) => h + ": " + (row[i + 1] || "—")).join("\n") + "\n\nТаблица: " + ss.getUrl(),
    };
    if (isEmail) mail.replyTo = contact;
    MailApp.sendEmail(mail);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Проверка в браузере: открой ссылку /exec — должно показать {"ok":true,"hello":"..."}
function doGet() { return json_({ ok: true, hello: "Форма заявок работает" }); }

// Таблица: та, к которой привязан скрипт; если скрипт создан отдельно — своя таблица «Заявки с сайта» на Диске
function book_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("SHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create("Заявки с сайта");
  props.setProperty("SHEET_ID", ss.getId());
  return ss;
}
// Запусти один раз вручную (▶ Run → setup), чтобы выдать доступы и создать таблицу
function setup() { Logger.log(book_().getUrl()); }

function clean_(v, max) { return String(v == null ? "" : v).trim().slice(0, max); }
// Не даём строкам вида =HYPERLINK(...) выполниться как формула
function safeCell_(v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
