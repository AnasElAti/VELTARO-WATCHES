const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("New Year countdown labels are translated in English, French and Arabic", () => {
  const dictionaryStart = source.indexOf("const VELTARO_TRANSLATIONS = {");
  const dictionaryEnd = source.indexOf("function translateText", dictionaryStart);
  const dictionaries = source.slice(dictionaryStart, dictionaryEnd);
  for (const language of ["en:", "fr:", "ar:"]) assert.ok(dictionaries.includes(language));
  for (const key of ["DAYS", "HOURS", "MINUTES", "SECONDS", "WELCOME TO 2027 — TIMELESS ELEGANCE."]) {
    assert.equal((dictionaries.match(new RegExp('"'+key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")+'"\\s*:/g')) || []).length, 3, key+" must exist in all three dictionaries");
  }
  assert.match(source, /id="veltaro-count-days"/);
  assert.match(source, /id="veltaro-count-hours"/);
  assert.match(source, /id="veltaro-count-minutes"/);
  assert.match(source, /id="veltaro-count-seconds"/);
});
