// Jalankan: node --test uji/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buangBaris, keBerbaris, keGundul } from '../baris.js';

const baca = f => JSON.parse(readFileSync(new URL(`../kitab/${f}`, import.meta.url)));
const kitab = baca('matan-abi-syuja.json'), baris = baca('matan-abi-syuja.baris.json');
const semua = [...kitab.bab.map((b, i) => ['bab ' + i, b.arab, baris.bab[i]]),
  ...kitab.bab.flatMap(b => b.fasal.map(f => ['fasal ' + f.n, f.arab, baris.fasal[f.n]]))];
const kata = semua.flatMap(([n, , t]) => t.split(' ').map((w, i, a) => [n, w, a[i + 1] || '']));

test('huruf teks berbaris sama tepat dengan teks gundul', () => {
  assert.equal(Object.keys(baris.fasal).length, 145);
  assert.equal(baris.bab.length, kitab.bab.length);
  for (const [n, gundul, t] of semua) assert.equal(buangBaris(t), gundul, n);
});

test('kedudukan ditukar pergi dan balik tanpa berubah', () => {
  assert.equal(keBerbaris('بَابٌ', 1), 2);
  assert.equal(keBerbaris('بَابٌ', 0), 0);
  assert.equal(keBerbaris('بَابٌ', 3), 5);
  for (const [n, gundul, t] of semua)
    for (let i = 0; i <= gundul.length; i++) assert.equal(keGundul(t, keBerbaris(t, i)), i, n);
});

test('syaddah sentiasa bersama baris dan tiada baris bertindih', () => {
  for (const [n, w] of kata) {
    assert.doesNotMatch(w, /\u0651(?![\u064B-\u0650])/, `${n}: ${w}`);
    assert.doesNotMatch(w, /[\u064B-\u0650\u0652][\u064B-\u0652]/, `${n}: ${w}`);
  }
});

test('tiada huruf mati bertemu hamzah wasal', () => {
  for (const [n, w, lepas] of kata)
    if (/^ا/.test(lepas)) assert.doesNotMatch(w, /\u0652$/, `${n}: ${w} ${lepas}`);
});

test('ال syamsiah bersyaddah, qamariah bersukun, dan tidak bertanwin', () => {
  for (const [n, w] of kata) {
    const m = w.match(/^(?:[وفبك][\u064E\u0650])*ال(\u0652?)([ء-ي])(\u0651?)/);
    if (!m) continue;
    // Selepas ال, kata berpangkal hamzah wasal atau "al-iltiqa'" mengambil bentuk lain.
    if (/اللَّ?ه|الْتِ|اللَّه/.test(w)) continue;
    const syamsiah = 'تثدذرزسشصضطظلن'.includes(m[2]);
    assert.equal(!!m[3], syamsiah, `${n}: ${w}`);
    assert.equal(!!m[1], !syamsiah, `${n}: ${w}`);
    assert.doesNotMatch(w, /[\u064B-\u064D]/, `${n}: ${w}`);
  }
});
