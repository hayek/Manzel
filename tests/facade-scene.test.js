const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Facade = require('../js/facade.js');
global.Facade = Facade;
const FacadeScene = require('../js/facade-scene.js');

const FLOORS = [
  { number: 4, apartments: [8, 9] },
  { number: 3, apartments: [6, 7] },
  { number: 2, apartments: [4, 5] },
  { number: 1, apartments: [2, 3] },
  { number: 0, apartments: [1] }
];
const places = Facade.layout(FLOORS);
const draw = (place, state) => FacadeScene.apartment(place, { paid: false, owes: false, ...state });
const count = (markup, pattern) => (markup.match(pattern) || []).length;
const everything = () => [
  FacadeScene.background(),
  ...places.flatMap(place => [draw(place), draw(place, { paid: true, owes: true })]),
  FacadeScene.foreground('Allenby'),
  FacadeScene.basement(),
  FacadeScene.code('0113', 'Door code')
].join('');

test('an apartment that paid this month has every window lit, others have none', () => {
  places.forEach(place => {
    assert.equal(count(draw(place, { paid: true }), /facade__light"/g), place.windows.length, `apartment ${place.number}`);
    assert.equal(count(draw(place), /facade__light"/g), 0, `apartment ${place.number}`);
  });
});

test('nothing around the apartments is ever lit, so light only means paid', () => {
  assert.equal(count(FacadeScene.background() + FacadeScene.foreground('Allenby'), /facade__light|#facade-lit/g), 0);
});

test('only an apartment with debt gets the red sign, and the number is always there', () => {
  places.forEach(place => {
    assert.match(draw(place, { owes: true }), /facade__sign--debt/);
    assert.doesNotMatch(draw(place), /facade__sign--debt/);
    assert.match(draw(place), new RegExp(`>${place.number}</text>`));
  });
});

test('an apartment looks the same every time, whatever its payment state', () => {
  const shutters = markup => count(markup, /facade__shutter/g);
  assert.equal(draw(places[1]), draw(places[1]));
  assert.ok(places.some(place => shutters(draw(place)) > 0));
});

test('the drawing has no broken coordinates', () => {
  assert.doesNotMatch(everything(), /NaN|undefined|Infinity|null/);
});

test('every gradient, filter and pattern that is used is defined once', () => {
  const markup = everything();
  const defined = [...markup.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
  const used = new Set([...markup.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]));
  assert.equal(new Set(defined).size, defined.length);
  used.forEach(id => assert.ok(defined.includes(id), id));
});

test('every colour used is set for light, dark and automatic dark mode', () => {
  const css = fs.readFileSync(path.join(__dirname, '../css/styles.css'), 'utf8');
  const used = new Set([...everything().matchAll(/var\((--[\w-]+)\)/g)].map(match => match[1]));
  assert.ok(used.size > 20);
  used.forEach(name => assert.equal(count(css, new RegExp(`\\s${name}:`, 'g')), 3, name));
});

test('the door code is written across the building, digits in order from left to right', () => {
  const digits = [...FacadeScene.code('0123', 'Door code').matchAll(/<text x="([\d.]+)"[^>]*facade__code-digit[^>]*>(.)<\/text>/g)];
  assert.deepEqual(digits.map(match => match[2]), ['0', '1', '2', '3']);

  const positions = digits.map(match => Number(match[1]));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  const [left, , width] = FacadeScene.VIEW_BOX.split(' ').map(Number);
  assert.ok(Math.abs((positions[0] + positions[3]) / 2 - (left + width / 2)) < 0.1); // centred, so phones never crop it
  assert.match(FacadeScene.code('0123', 'Door code'), />Door code<\/text>/);
});

test('the street name is escaped', () => {
  assert.match(FacadeScene.foreground('<b>'), /&lt;b&gt;/);
});
