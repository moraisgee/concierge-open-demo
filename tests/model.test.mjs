import test from 'node:test';
import assert from 'node:assert/strict';
import { answer, changeItinerary, filterVenues, initial, money, sanitize, toggle, totals, venues } from '../model.mjs';

test('initial state has three experiences and R$56 in estimated costs', () => {
  const plan = initial();
  assert.deepEqual(totals(plan), { itinerary: 5600, expenses: 0, total: 5600, balance: 34400 });
  plan.itinerary[1].pop();
  assert.deepEqual(initial().itinerary[1], ['varanda', 'forno']);
});

test('filters each fictional category independently', () => {
  assert.equal(filterVenues('todos').length, venues.length);
  for (const kind of ['natureza', 'cultura', 'sabores']) {
    const results = filterVenues(kind);
    assert.equal(results.length, 2);
    assert.ok(results.every(item => item.kind === kind));
  }
  assert.deepEqual(filterVenues('unknown'), []);
});

test('adding and removing itinerary rows is deterministic and idempotent', () => {
  const start = initial();
  const added = changeItinerary(start, 3, 'atelier', true);
  assert.deepEqual(added.itinerary[3], ['atelier']);
  assert.deepEqual(start.itinerary[3], []);
  assert.deepEqual(changeItinerary(added, 3, 'atelier', true), added);
  assert.deepEqual(changeItinerary(added, 3, 'atelier', false), start);
  assert.equal(changeItinerary(start, 4, 'atelier', true), start);
  assert.equal(changeItinerary(start, 2, 'unknown', true), start);
});

test('persistence discards unexpected keys, duplicate IDs and injected strings', () => {
  const clean = sanitize({ itinerary: { 1: ['varanda', '<script>', 'varanda'], 2: 'museu', 4: ['mesa'] }, expenses: ['lanche', 'lanche', 'unknown'], tasks: ['chuva', 'unknown'], budget: '20000', arbitrary: 'dropped' });
  assert.deepEqual(clean, { itinerary: { 1: ['varanda'], 2: [], 3: [] }, expenses: ['lanche'], tasks: ['chuva'], budget: 40000 });
  assert.deepEqual(sanitize(null), initial());
  assert.deepEqual(sanitize([]), initial());
  assert.equal(sanitize({ budget: 20000 }).budget, 20000);
});

test('expenses and negative balance use exact integer arithmetic', () => {
  const start = sanitize({ ...initial(), budget: 20000, itinerary: { 1: ['mesa'], 2: ['mesa'], 3: ['mesa'] } });
  const updated = toggle(start, 'expenses', 'transporte', true);
  assert.deepEqual(totals(updated), { itinerary: 17400, expenses: 3600, total: 21000, balance: -1000 });
  assert.match(answer('saldo', updated), /acima/);
  assert.match(answer('saldo', start), new RegExp(money(2600).replace(/\$/g, '\\$')));
  assert.deepEqual(toggle(updated, 'expenses', 'transporte', true), updated);
  assert.deepEqual(toggle(updated, 'expenses', 'transporte', false), start);
  assert.equal(toggle(start, 'arbitrary', 'transporte', true), start);
});

test('guide uses constrained synthetic inputs, checklist obeys allowlist', () => {
  assert.match(answer('gratis', initial()), /Varanda das Brumas/);
  assert.match(answer('chuva', initial()), /Museu das Coisas Leves/);
  assert.match(answer('curto', initial()), /45 minutos/);
  assert.equal(answer('unknown', initial()), 'Escolha uma das perguntas sugeridas.');
  assert.deepEqual(toggle(initial(), 'tasks', 'pausas', true).tasks, ['pausas']);
  assert.deepEqual(toggle(initial(), 'tasks', 'unknown', true).tasks, []);
});
