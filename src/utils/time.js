import { clampInt, pad2, toInt, trimFifo } from './common.js';
import { fromLocale } from './locale.js';

/**
 * @param {number} ts
 * @returns {{ y: number, m: number, d: number }}
 */
export function tsToYmd(ts) {
  const d = new Date(ts);
  return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() };
}

/**
 * @param {number} y
 * @param {number} m
 * @param {number} d
 * @returns {number}
 */
export function ymdToTsStartOfDay(y, m, d) {
  return new Date(y, m, d, 0, 0, 0, 0).getTime();
}

/**
 * @param {number} ts
 * @returns {number}
 */
export function startOfDayTs(ts) {
  const { y, m, d } = tsToYmd(ts);
  return ymdToTsStartOfDay(y, m, d);
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {boolean}
 */
export function isSameDay(a, b) {
  return startOfDayTs(a) === startOfDayTs(b);
}

/**
 * @param {number|null} focusDate
 * @param {number} dayTs
 * @returns {boolean}
 */
export function isFocusDay(focusDate, dayTs) {
  return focusDate != null && isSameDay(focusDate, dayTs);
}

/**
 * @param {number} ts
 * @param {{ enableTime: boolean, timePart: { hours: number, minutes: number } }} state
 * @returns {Date}
 */
export function timestampToPickerDate(ts, state) {
  const d = new Date(ts);
  if (state.enableTime) {
    d.setHours(state.timePart.hours, state.timePart.minutes, 0, 0);
  } else {
    d.setHours(0, 0, 0, 0);
  }
  return d;
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {number} dayTs
 * @returns {boolean}
 */
export function isDayDisabled(state, dayTs) {
  const d = startOfDayTs(dayTs);
  if (!_isInRange(state, d, d)) {
    return true;
  }
  let lo = 0;
  let hi = state.disabledDatesSorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = state.disabledDatesSorted[mid];
    if (v === d) {
      return true;
    }
    if (v < d) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return false;
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {number} y
 * @param {number} m
 * @returns {boolean}
 */
export function isMonthDisabled(state, y, m) {
  const monthStart = ymdToTsStartOfDay(y, m, 1);
  const monthEnd = ymdToTsStartOfDay(y, m, daysInMonth(y, m));
  if (!_isInRange(state, monthStart, monthEnd)) {
    return true;
  }
  return false;
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {number} y
 * @returns {boolean}
 */
export function isYearDisabled(state, y) {
  return !_isInRange(state, ymdToTsStartOfDay(y, 0, 1), ymdToTsStartOfDay(y, 11, 31));
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {boolean} [rangeEnd]
 * @returns {number}
 */
export function getLastSelectionAnchor(state, rangeEnd = false) {
  const sel = state.selectedDates;
  if (state.range) {
    const ranges = /** @type {number[][]} */ (sel);
    if (ranges.length) {
      return ranges[ranges.length - 1][rangeEnd ? 1 : 0];
    }
  } else if (/** @type {number[]} */ (sel).length) {
    return /** @type {number[]} */ (sel)[sel.length - 1];
  }
  return state.viewDate;
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {number} y
 * @param {number} [m]
 * @returns {boolean}
 */
export function isMonthSelected(state, y, m) {
  const picks = [];
  if (state.range) {
    const ranges = /** @type {number[][]} */ (state.selectedDates);
    for (let i = 0; i < ranges.length; i++) {
      picks.push(tsToYmd(ranges[i][0]), tsToYmd(ranges[i][1]));
    }
  } else {
    const dates = /** @type {number[]} */ (state.selectedDates);
    for (let i = 0; i < dates.length; i++) {
      picks.push(tsToYmd(dates[i]));
    }
  }
  for (let i = 0; i < picks.length; i++) {
    if (picks[i].y !== y) {
      continue;
    }
    if (m === undefined || picks[i].m === m) {
      return true;
    }
  }
  return false;
}

/**
 * @param {number} ts
 * @param {number} start
 * @param {number} end
 * @returns {boolean}
 */
export function isInClosedRangeDay(ts, start, end) {
  const day = startOfDayTs(ts);
  const s = startOfDayTs(start);
  const e = startOfDayTs(end);
  return day >= s && day <= e;
}

/**
 * @param {number} y
 * @param {number} yearViewCount
 * @param {number} yearViewRadius
 * @returns {number}
 */
export function yearBlockStart(y, yearViewCount, yearViewRadius) {
  return yearViewCount === 12 ? Math.floor(y / 12) * 12 : y - yearViewRadius;
}

/**
 * @param {number} y
 * @param {number} m
 * @returns {number}
 */
export function daysInMonth(y, m) {
  return new Date(y, m + 1, 0).getDate();
}

/**
 * @param {number|Date|string|null|undefined} value
 * @returns {number|null}
 */
export function toTimestamp(value) {
  if (value == null || value === '') {
    return null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof value === 'string') {
    return _timestampFromDateString(value);
  }
  return null;
}

/**
 * @param {number} y
 * @param {number} m
 * @returns {number} 0-6 Sun-Sat
 */
export function firstWeekdayOfMonth(y, m) {
  return new Date(y, m, 1).getDay();
}

/**
 * @param {number} ts
 * @param {number} delta
 * @returns {{ y: number, m: number, ts: number }}
 */
export function addMonths(ts, delta) {
  const { y, m, d } = tsToYmd(ts);
  const ref = new Date(y, m + delta, 1);
  const ny = ref.getFullYear();
  const mm = ref.getMonth();
  const dim = daysInMonth(ny, mm);
  const dd = Math.min(d, dim);
  return { y: ny, m: mm, ts: ymdToTsStartOfDay(ny, mm, dd) };
}

/**
 * @param {number} ts
 * @param {number} delta
 * @returns {{ y: number, m: number, ts: number }}
 */
export function addYears(ts, delta) {
  const { y, m, d } = tsToYmd(ts);
  const ny = y + delta;
  const dim = daysInMonth(ny, m);
  const dd = Math.min(d, dim);
  return { y: ny, m, ts: ymdToTsStartOfDay(ny, m, dd) };
}

/**
 * @param {string} format
 * @param {number} ts
 * @param {{ hours?: number, minutes?: number }|null|undefined} timePart
 * @param {import('./state.js').LightpickrInternalState|import('./state.js').LightpickrOptions|null|undefined} [state]
 * @param {{ start: number, end: number }|null|undefined} [blockYears]
 * @returns {string}
 */
export function formatDate(format, ts, timePart, state, blockYears = null) {
  const { y, m, d } = tsToYmd(ts);
  const dateObj = new Date(ts);
  const dow = dateObj.getDay();
  const hours = typeof timePart?.hours === 'number' ? timePart.hours : dateObj.getHours();
  const minutes = typeof timePart?.minutes === 'number' ? timePart.minutes : dateObj.getMinutes();
  const monthShort = fromLocale(state.locale, 'monthsShort');
  const monthLong = fromLocale(state.locale, 'monthsLong');
  const dayShort = fromLocale(state.locale, 'weekdaysShort');
  const dayLong = fromLocale(state.locale, 'weekdaysLong');
  const yy = String(y).slice(-2);
  const yearViewCount = clampInt(state?.yearViewCount, 1, Number.POSITIVE_INFINITY, 12);

  const blockStart =
    blockYears != null ? blockYears.start : yearBlockStart(y, yearViewCount, toInt(state?.yearViewRadius, 5));
  const blockEnd = blockYears != null ? blockYears.end : blockStart + yearViewCount - 1;

  const tokens = {
    yyyy1: () => String(blockStart),
    yyyy2: () => String(blockEnd),

    MMMM: () => monthLong[m] || '',
    MMM: () => monthShort[m] || '',

    yyyy: () => String(y),
    YYYY: () => String(y),
    yy: () => yy,

    MM: () => pad2(m + 1),
    M: () => String(m + 1),

    dd: () => pad2(d),
    DD: () => pad2(d),
    d: () => String(d),
    D: () => String(d),

    EEEE: () => dayLong[dow] || '',
    E: () => dayShort[dow] || '',

    HH: () => pad2(hours),
    mm: () => pad2(minutes),

    T: () => String(ts),
  };

  const tokenNames = Object.keys(tokens).sort((a, b) => b.length - a.length);

  let out = '';
  let i = 0;
  while (i < format.length) {
    const token = tokenNames.find((token) => format.startsWith(token, i));

    if (token) {
      out += tokens[token]();
      i += token.length;
    } else {
      out += format[i++];
    }
  }
  return out;
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {number} hours
 * @param {number} minutes
 * @returns {import('./state.js').LightpickrInternalState}
 */
export function setTimePart(state, hours, minutes) {
  const next = Object.assign({}, state);
  const h = _clampToStep(hours, state.minHours, state.maxHours, state.hoursStep);
  const m = _clampToStep(minutes, state.minMinutes, state.maxMinutes, state.minutesStep);
  next.timePart = { hours: h, minutes: m };
  return next;
}

/**
 * @param {import('./state.js').LightpickrInternalState} state
 * @returns {number[]|number[][]}
 */
export function cloneSelectedDates(state) {
  if (!state.selectedDates || !state.selectedDates.length) {
    return [];
  }
  if (Array.isArray(state.selectedDates[0])) {
    return state.selectedDates.map((pair) => /** @type {number[]} */ (pair).slice());
  }
  return /** @type {number[]} */ (state.selectedDates).slice();
}

/**
 * @param {{ range: boolean, multipleEnabled: boolean, multipleLimit: number }} state
 * @param {unknown} selectedDates
 * @returns {number[]|number[][]}
 */
export function parseSelectedDates(state, selectedDates) {
  if (!Array.isArray(selectedDates)) {
    return [];
  }
  if (state.range) {
    const pairs = [];
    for (let i = 0; i < selectedDates.length; i++) {
      const pair = selectedDates[i];
      if (!Array.isArray(pair) || pair.length < 2) {
        continue;
      }
      const a = toTimestamp(pair[0]);
      const b = toTimestamp(pair[1]);
      if (a == null || b == null) {
        continue;
      }
      pairs.push([startOfDayTs(Math.min(a, b)), startOfDayTs(Math.max(a, b))]);
    }
    return trimFifo(pairs, state.multipleLimit);
  }
  const normalized = [];
  for (let i = 0; i < selectedDates.length; i++) {
    const ts = toTimestamp(selectedDates[i]);
    if (ts == null) {
      continue;
    }
    const day = startOfDayTs(ts);
    if (normalized.indexOf(day) < 0) {
      normalized.push(day);
    }
  }
  if (state.multipleEnabled) {
    return trimFifo(normalized, state.multipleLimit);
  }
  return normalized.length ? [normalized[0]] : [];
}

/**
 * @param {number} dayTs
 * @param {number[]} dates
 * @returns {number}
 */
export function findDayIndex(dayTs, dates) {
  return (Array.isArray(dates) ? dates : []).findIndex((x) => isSameDay(x, dayTs));
}

/**
 * @private
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @param {number} step
 * @returns {number}
 */
function _clampToStep(value, min, max, step) {
  const bounded = Math.max(min, Math.min(max, Math.floor(value)));
  const offset = bounded - min;
  const snapped = min + Math.round(offset / step) * step;
  return Math.max(min, Math.min(max, snapped));
}

/**
 * @private
 * @param {string} str
 * @returns {number|null}
 */
function _timestampFromDateString(str) {
  const trimmed = String(str).trim();
  if (!trimmed) {
    return null;
  }
  /** Same separator twice: YYYY-MM-DD, optional T or space + H:mm[:ss]. */
  const m = /^(\d{4})([-/.])(\d{2})\2(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(trimmed);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[3]);
    const d = Number(m[4]);
    if (m[5] !== undefined) {
      const h = Number(m[5]);
      const mi = Number(m[6]);
      const s = m[7] != null ? Number(m[7]) : 0;
      if (!Number.isFinite(h) || !Number.isFinite(mi) || !Number.isFinite(s)) {
        return null;
      }
      if (h < 0 || h > 23 || mi < 0 || mi > 59 || s < 0 || s > 59) {
        return null;
      }
      return _localTimestampFromParts(y, mo, d, h, mi, s);
    }
    return _localTimestampFromParts(y, mo, d);
  }
  if (/^\d{4}[/.]\d/.test(trimmed)) {
    return null;
  }
  if (/^\d{8}$/.test(trimmed)) {
    return null;
  }
  if (
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ||
    /^\d{4}\/\d{2}\/\d{2}$/.test(trimmed) ||
    /^\d{4}\.\d{2}\.\d{2}$/.test(trimmed)
  ) {
    return null;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * @private
 * @param {number} y
 * @param {number} mo
 * @param {number} d
 * @param {number} [h]
 * @param {number} [mi]
 * @param {number} [sec]
 * @returns {number|null}
 */
function _localTimestampFromParts(y, mo, d, h, mi, sec) {
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) {
    return null;
  }
  const m = Math.floor(mo) - 1;
  if (m < 0 || m > 11 || d < 1 || d > daysInMonth(y, m)) {
    return null;
  }
  if (h == null || mi == null) {
    return ymdToTsStartOfDay(y, m, d);
  }
  const s = sec != null ? sec : 0;
  if (h < 0 || h > 23 || mi < 0 || mi > 59 || s < 0 || s > 59) {
    return null;
  }
  const t = new Date(y, m, d, h, mi, s, 0).getTime();
  return Number.isFinite(t) ? t : null;
}

/**
 * @private
 * @param {import('./state.js').LightpickrInternalState} state
 * @param {number} start
 * @param {number} end
 * @returns {boolean}
 */
function _isInRange(state, start, end) {
  if (state.minDate != null && end < state.minDate) {
    return false;
  }
  if (state.maxDate != null && start > state.maxDate) {
    return false;
  }
  return true;
}
