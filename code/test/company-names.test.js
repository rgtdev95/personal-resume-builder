'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { preserveCompanyNames } = require('../routes/documents');

const companiesFor = (names, source) =>
  preserveCompanyNames(
    names.map((company) => ({ title: 'Analyst', company, bullets: [] })),
    source
  );

test('keeps a company name that already matches the work history', () => {
  const r = companiesFor(['Northwind Traders'], '### Role\nSupport Analyst at Northwind Traders (2021-2024)');
  assert.deepEqual(r.experience.map((e) => e.company), ['Northwind Traders']);
  assert.deepEqual(r.unverified_companies, []);
});

test('restores the work history spelling when the model re-cases or re-punctuates', () => {
  const source = 'Worked at TailSpin Toys and at Fabrikam’s Bakery.';
  const r = companiesFor(['Tailspin Toys', 'Fabrikams Bakery'], source);
  assert.deepEqual(r.experience.map((e) => e.company), ['TailSpin Toys', 'Fabrikam’s Bakery']);
});

test('restores a legal suffix the model dropped', () => {
  const source = '## Contoso Solutions Philippines, Inc.\nService desk lead.\n\nLater moved to Litware Pte. Ltd.';
  const r = companiesFor(['Contoso Solutions Philippines', 'Litware'], source);
  assert.deepEqual(r.experience.map((e) => e.company), ['Contoso Solutions Philippines, Inc.', 'Litware Pte. Ltd.']);
});

test('replaces a legal suffix the model added or reworded', () => {
  const r = companiesFor(['Adventure Works Corporation', 'Proseware Inc.'], 'Adventure Works Corp. then Proseware');
  assert.deepEqual(r.experience.map((e) => e.company), ['Adventure Works Corp.', 'Proseware']);
});

test('prefers the fullest form written in the work history', () => {
  const source = 'Wingtip Labs was a great team.\n\n### Wingtip Labs, LLC\nBuilt internal tools.';
  assert.equal(companiesFor(['Wingtip Labs'], source).experience[0].company, 'Wingtip Labs, LLC');
});

test('does not swallow ordinary words or sentence punctuation after a name', () => {
  const source = 'At Blue Yonder limited budgets forced trade-offs. I joined Coho Corporation. Later, Alpine co-led a migration.';
  const r = companiesFor(['Blue Yonder', 'Coho Corporation', 'Alpine'], source);
  assert.deepEqual(r.experience.map((e) => e.company), ['Blue Yonder', 'Coho Corporation', 'Alpine']);
});

test('does not match a name inside a longer word or across a line break', () => {
  const r = companiesFor(['Acme', 'Fourth Coffee'], 'Acmeware support\nFourth\nCoffee');
  assert.deepEqual(r.experience.map((e) => e.company), ['Acme', 'Fourth Coffee']);
  assert.deepEqual(r.unverified_companies, ['Acme', 'Fourth Coffee']);
});

test('keeps but reports a name that is not in the work history', () => {
  const r = companiesFor(['Graphic Design Institute', 'Graphic Design Institute'], 'Worked at Margie’s Travel.');
  assert.equal(r.experience[0].company, 'Graphic Design Institute');
  assert.deepEqual(r.unverified_companies, ['Graphic Design Institute']);
});

test('leaves blank companies, other fields, and non-array input alone', () => {
  const r = preserveCompanyNames([{ title: 'Freelancer', company: '', bullets: ['x'] }], 'anything');
  assert.deepEqual(r.experience, [{ title: 'Freelancer', company: '', bullets: ['x'] }]);
  assert.deepEqual(preserveCompanyNames(undefined, 'anything'), { experience: undefined, unverified_companies: [] });
});
