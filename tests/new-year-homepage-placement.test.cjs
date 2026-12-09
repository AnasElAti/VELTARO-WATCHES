const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('New Year 2027 campaign appears immediately after the homepage hero and before Homme/Femme shortcuts', () => {
  const heroEnd = html.indexOf('</section>', html.indexOf('<section class="hero" id="home">'));
  const campaign = html.indexOf('<section class="veltaro-new-year" id="veltaro-new-year-2027"');
  const gender = html.indexOf('<section class="gender-showcase"');
  assert.ok(heroEnd >= 0 && campaign > heroEnd && gender > campaign);
});

test('New Year campaign retains the full message, live countdown and collection link', () => {
  const start = html.indexOf('<section class="veltaro-new-year" id="veltaro-new-year-2027"');
  const end = html.indexOf('</section>', start);
  const campaign = html.slice(start, end);
  for (const phrase of ['NEW YEAR 2027', 'A NEW YEAR. A NEW ERA OF ELEGANCE.', 'Discover our special offers and curated watch bundles.', 'DAYS', 'HOURS', 'MINUTES', 'SECONDS', 'VELTARO WATCHES', 'TIMELESS ELEGANCE']) assert.ok(campaign.includes(phrase), phrase);
  assert.match(campaign, /href="#collection"/);
});
