import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import lightpickrDefaults from '../src/core/defaults.js';
import { ymdToTsStartOfDay } from '../src/utils/time.js';

const dom = new JSDOM('<!doctype html><html><body><input id="d" /><div id="c"></div></body></html>', {
  pretendToBeVisual: true,
  url: 'https://example.test/',
});

global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.HTMLInputElement = dom.window.HTMLInputElement;
global.Node = dom.window.Node;
global.Element = dom.window.Element;
global.MouseEvent = dom.window.MouseEvent;
global.getComputedStyle = dom.window.getComputedStyle;

const { default: Lightpickr } = await import('../src/index.js');

assert.equal(typeof Lightpickr, 'function');

const input = document.querySelector('#d');
const showCalls = [];
const hideCalls = [];
const selectCalls = [];
const p = new Lightpickr(input, {
  inline: false,
  onShow(isFinished) {
    showCalls.push(isFinished);
  },
  onHide(isFinished) {
    hideCalls.push(isFinished);
  },
  onSelect(payload) {
    selectCalls.push(payload.trigger);
  },
});
assert.ok(p.$datepicker);
assert.equal(p.visible, false);
p.show();
assert.equal(p.visible, true);
assert.match(String(p.$datepicker.style.top), /^\d+(?:\.\d+)?px$/);
assert.match(String(p.$datepicker.style.left), /^\d+(?:\.\d+)?px$/);
p.hide();
assert.equal(p.visible, false);
assert.deepEqual(showCalls, [false, true]);
assert.deepEqual(hideCalls, [false, true]);
p.selectDate('2026-03-15');
p.unselectDate('2026-03-15');
assert.deepEqual(selectCalls, ['select', 'unselect']);

const container = document.querySelector('#c');
const inline = new Lightpickr(container, { inline: true, multiple: 2 });
assert.equal(inline.visible, true);
assert.equal(inline._state.inline, true);

const rangeHost = document.createElement('div');
document.body.appendChild(rangeHost);
const range = new Lightpickr(rangeHost, {
  inline: true,
  range: true,
  startDate: '2026-04-01',
  selectedDates: [['2026-04-15', '2026-04-16']],
});
const day14 = range.$datepicker.querySelector(
  `[${range._state.attributes.day}="${String(ymdToTsStartOfDay(2026, 3, 14))}"]`,
);
assert.ok(day14 instanceof HTMLElement);
day14.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
assert.deepEqual(range._state.selectedDates, []);
assert.equal(range._state.pendingRangeStart, ymdToTsStartOfDay(2026, 3, 14));
const day18 = range.$datepicker.querySelector(
  `[${range._state.attributes.day}="${String(ymdToTsStartOfDay(2026, 3, 18))}"]`,
);
assert.ok(day18 instanceof HTMLElement);
day18.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
assert.deepEqual(range._state.selectedDates, [[ymdToTsStartOfDay(2026, 3, 14), ymdToTsStartOfDay(2026, 3, 18)]]);
assert.equal(range._state.pendingRangeStart, null);

const multiRangeInput = document.createElement('input');
document.body.appendChild(multiRangeInput);
const multiRange = new Lightpickr(multiRangeInput, {
  range: true,
  multiple: 2,
  autoClose: true,
  startDate: '2026-04-01',
});
multiRange.show();
assert.equal(multiRange.visible, true);
multiRange.selectDate('2026-04-01');
assert.equal(multiRange.visible, true);
multiRange.selectDate('2026-04-05');
assert.equal(multiRange.visible, true);
multiRange.selectDate('2026-04-10');
assert.equal(multiRange.visible, true);
multiRange.selectDate('2026-04-15');
assert.equal(multiRange.visible, false);
multiRange.destroy();
multiRangeInput.remove();

const singleRangeInput = document.createElement('input');
document.body.appendChild(singleRangeInput);
const singleRange = new Lightpickr(singleRangeInput, {
  range: true,
  autoClose: true,
  startDate: '2026-04-01',
});
singleRange.show();
singleRange.selectDate('2026-04-01');
assert.equal(singleRange.visible, true);
singleRange.selectDate('2026-04-05');
assert.equal(singleRange.visible, false);
singleRange.destroy();
singleRangeInput.remove();

range.destroy();
rangeHost.remove();
inline.destroy();
p.destroy();

const onlyTimeHost = document.createElement('div');
document.body.appendChild(onlyTimeHost);
const ot = new Lightpickr(onlyTimeHost, { inline: true, onlyTime: true });
assert.equal(ot._state.onlyTime, true);
assert.equal(ot._state.enableTime, true);
assert.ok(ot.$datepicker.querySelector(`.${lightpickrDefaults.classes.timePanel}`));
assert.equal(ot.$datepicker.querySelector(`.${lightpickrDefaults.classes.header}`), null);
ot.destroy();
onlyTimeHost.remove();

const wrap = document.createElement('div');
const firstInput = document.createElement('input');
const secondInput = document.createElement('input');
wrap.append(firstInput, secondInput);
document.body.appendChild(wrap);
secondInput.addEventListener('focusin', (ev) => {
  ev.stopPropagation();
});
let wrapShows = 0;
const wrapPicker = new Lightpickr(wrap, {
  inline: false,
  onShow() {
    wrapShows += 1;
  },
});
assert.equal(wrapPicker.visible, false);
firstInput.dispatchEvent(new window.Event('focusin', { bubbles: true }));
assert.equal(wrapPicker.visible, true);
assert.equal(wrapShows, 2);
wrapPicker.hide();
wrapShows = 0;
secondInput.dispatchEvent(new window.Event('focusin', { bubbles: true }));
assert.equal(wrapPicker.visible, true);
assert.equal(wrapShows, 2);
wrapPicker.destroy();
wrap.remove();

const clickWrap = document.createElement('div');
const clickInput = document.createElement('input');
clickWrap.append(clickInput);
document.body.appendChild(clickWrap);
clickInput.addEventListener('click', (ev) => {
  ev.stopPropagation();
});
const clickPicker = new Lightpickr(clickWrap, { inline: false, showEvent: 'click' });
assert.equal(clickPicker.visible, false);
clickInput.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
assert.equal(clickPicker.visible, true);
clickPicker.destroy();
clickWrap.remove();

console.log('smoke OK');
