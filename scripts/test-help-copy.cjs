'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');
const argument = process.argv.indexOf('--html');
const file = argument >= 0 ? process.argv[argument + 1] : path.join(__dirname, '../src/index.template.html');
let html = fs.readFileSync(file, 'utf8');
const payload = html.match(/<script id="self-extract-payload"[^>]*>([A-Za-z0-9+/=\s]+)<\/script>/);
if (payload) html = gunzipSync(Buffer.from(payload[1], 'base64')).toString('utf8');
const excluded = [
  "ダイアログを開いている間は背景のスクロールを止めます。ヘルプは見出しと閉じるボタンを残し、本文だけスクロールできます。",
  "While a dialog is open, background scrolling is locked. Help keeps its heading and Close button visible while only the body scrolls. "
];
for (const text of excluded) {
  assert.equal(html.includes(text), false, `User-facing help must exclude obsolete audit/implementation copy: ${text}`);
}
const help = html.match(/function renderHelp\(\)\{([\s\S]*?)\n  function renderSettings/)[1];
const aboutIcon = html.match(/<svg class="about-icon"[^>]*>([\s\S]*?)<\/svg>/)[1];
assert.equal(aboutIcon, '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor" stroke="none"/>', 'App info uses the Large Print Tiler icon');
const languages = [...help.matchAll(/(ja|en):\s*`([^`]+)`/g)];
assert.deepEqual(languages.map(([, locale]) => locale), ['ja', 'en']);
for (const [, locale, copy] of languages) {
  const text = copy.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.ok(locale === 'ja' ? text.length < 280 : text.split(' ').length < 115, 'Quick-start help stays short');
}
assert.match(help, /<h3>使い方<\/h3>/);
assert.match(help, /<h3>How to use<\/h3>/);
assert.match(help, /入力値と単位/);
assert.match(help, /values and units/);
console.log('User-facing help copy regression passed.');
