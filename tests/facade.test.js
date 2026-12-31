const test = require('node:test');
const assert = require('node:assert/strict');
const Facade = require('../js/facade.js');

// The building tab as SheetsAPI returns it: top floor first
const FLOORS = [
  { number: 4, apartments: [8, 9] },
  { number: 3, apartments: [6, 7] },
  { number: 2, apartments: [4, 5] },
  { number: 1, apartments: [2, 3] },
  { number: 0, apartments: [1] }
];
const apartments = Facade.layout(FLOORS);
const apt = number => apartments.find(entry => entry.number === number);
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('every apartment in the building tab gets a place', () => {
  assert.deepEqual(apartments.map(entry => entry.number).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('floors sit at the levels written on the permit drawing', () => {
  assert.deepEqual([1, 2, 4, 6, 8].map(number => apt(number).y), [-2.75, 0, 2.75, 5.5, 8.25]);
  assert.equal(apt(8).y + apt(8).height, Facade.WING.roof);
});

test('the only apartment on the lowest floor is right of the stairs, as drawn', () => {
  assert.equal(apt(1).side, 'right');
  assert.equal(apt(1).x, apt(3).x);
});

test('two apartments on a floor go left and right of the stairs', () => {
  assert.equal(apt(2).side, 'left');
  assert.equal(apt(3).side, 'right');
  assert.ok(apt(2).x + apt(2).width <= Facade.STAIRS.x);
  assert.ok(apt(3).x >= Facade.STAIRS.x + Facade.STAIRS.width);
});

test('apartments never overlap and stay inside the wing', () => {
  apartments.forEach((a, i) => {
    assert.ok(a.x >= 0 && a.x + a.width <= Facade.WING.width + 1e-9); // float rounding
    apartments.slice(i + 1).forEach(b => assert.equal(overlaps(a, b), false, `${a.number} and ${b.number}`));
  });
});

test('windows stay inside their own apartment and never sit under its number', () => {
  apartments.forEach(a => {
    assert.ok(a.windows.length >= 3);
    a.windows.forEach(w => {
      assert.ok(w.x >= a.x && w.x + w.width <= a.x + a.width, `window of ${a.number}`);
      assert.ok(w.y >= a.y && w.y + w.height <= a.y + a.height, `window of ${a.number}`);
      assert.equal(overlaps(w, a.plate), false, `number plate of ${a.number}`);
    });
  });
});

test('the basement is left of the stairs, under apartment 2, and not part of any apartment', () => {
  const { BASEMENT, SHELTER_WINDOW } = Facade;
  assert.equal(BASEMENT.y + BASEMENT.height, apt(2).y);
  assert.ok(BASEMENT.x + BASEMENT.width <= Facade.STAIRS.x);
  assert.ok(overlaps(BASEMENT, SHELTER_WINDOW));
  apartments.forEach(a => assert.equal(overlaps(BASEMENT, a), false, `apartment ${a.number}`));
});

test('only the left apartments on floors 1-3 have a balcony on this side', () => {
  assert.deepEqual(apartments.filter(a => a.balcony).map(a => a.number).sort(), [2, 4, 6]);
  assert.equal(overlaps(apt(2).balcony, apt(2).plate), false);
});
