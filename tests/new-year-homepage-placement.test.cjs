const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('New Year 2027 campaign is integrated into the homepage hero before Homme/Femme shortcuts', () => {
  const heroStart = html.indexOf('<section class="hero" id="home">');
  const heroEnd = html.indexOf('</section>', heroStart);
  const campaign = html.indexOf('<div class="veltaro-new-year veltaro-new-year-integrated"');
  const gender = html.indexOf('<section class="gender-showcase"');
  assert.ok(heroStart >= 0 && campaign > heroStart && campaign < heroEnd && gender > heroEnd);
  assert.equal(html.includes('<section class="veltaro-new-year"'), false);
});

test('Integrated New Year campaign retains the full message, countdown and collection link', () => {
  const start = html.indexOf('<div class="veltaro-new-year veltaro-new-year-integrated"');
  const end = html.indexOf('</div><a class="shop-now"', start);
  const campaign = html.slice(start, end);
  for (const phrase of ['NEW YEAR 2027', 'A NEW YEAR. A NEW ERA OF ELEGANCE.', 'Discover our special offers and curated watch bundles.', 'DAYS', 'HOURS', 'MINUTES', 'SECONDS', 'VELTARO WATCHES', 'TIMELESS ELEGANCE']) assert.ok(campaign.includes(phrase), phrase);
  assert.match(campaign, /href="#collection"/);
});
