import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import { certificates } from '../src/content/site.ts';

test('Dicoding Kiro completion keeps a verification link without long descriptions', () => {
  assert.equal(certificates.length, 9);
  assert.equal(new Set(certificates.map((c) => c[3])).size, 9);
  const [title, issuer, year, , details] = certificates[0];
  assert.equal(title, 'Spec-Driven Development dengan Kiro');
  assert.equal(issuer, 'Dicoding Indonesia');
  assert.equal(year, '2026');
  assert.equal(details.verificationUrl, 'https://www.dicoding.com/certificates/07Z6Q4VMRZQR');
  assert.equal('description' in details, false);
  assert.equal('evaluation' in details, false);
  for (const locale of ['id', 'en']) {
    assert.match(details.alt[locale], /Annas Tri Widagdo/);
    assert.ok(details.alt[locale].includes(title));
  }
  assert.ok(certificates.slice(1).every((c) => c.length === 4));
});

test('every certificate has an existing full image and thumbnail', () => {
  for (const [, , , file] of certificates) {
    for (const prefix of ['', 'thumb-'])
      assert.ok(existsSync(`public/assets/certificates/${prefix}${file}.webp`), `${prefix}${file}`);
  }
});
