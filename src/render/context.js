import { isInClosedRangeDay, isSameDay, isDayDisabled, isFocusDay, startOfDayTs } from '../utils/time.js';

/**
 * @typedef {object} RenderCtx
 * @property {number} date
 * @property {number} viewDate
 * @property {boolean} isSelected
 * @property {boolean} isDisabled
 * @property {boolean} isToday
 * @property {boolean} isInRange
 * @property {boolean} isRangeStart
 * @property {boolean} isRangeEnd
 * @property {boolean} isFocused
 * @property {boolean} isOutside
 * @property {boolean} isWeekend
 * @property {object} state
 * @property {object} instance
 */

/**
 * @param {import('../core/state.js').LightpickrInstance} instance
 * @param {number} dayTs
 * @param {boolean} outside
 * @returns {RenderCtx}
 */
export function buildCtx(instance, dayTs, outside = false) {
  const date = startOfDayTs(dayTs);
  const flags = _dayFlags(instance._state, date);
  return {
    date,
    viewDate: instance._state.viewDate,
    isSelected: flags.isSelected,
    isDisabled: flags.isDisabled,
    isToday: flags.isToday,
    isInRange: flags.isInRange,
    isRangeStart: flags.isRangeStart,
    isRangeEnd: flags.isRangeEnd,
    isFocused: isFocusDay(instance._state.focusDate, date),
    isOutside: outside,
    isWeekend: instance._state.weekends.indexOf(new Date(date).getDay()) >= 0,
    state: instance._state,
    instance,
  };
}

/**
 * @private
 * @param {import('../core/state.js').LightpickrInternalState} state
 * @param {number} date
 * @returns {object}
 */
function _dayFlags(state, date) {
  let isSelected = false;
  let isInRange = false;
  let isRangeStart = false;
  let isRangeEnd = false;
  if (state.range) {
    const ranges = /** @type {number[][]} */ (state.selectedDates);
    for (let i = 0; i < ranges.length; i++) {
      const a = ranges[i][0];
      const b = ranges[i][1];
      const atStart = isSameDay(date, a);
      const atEnd = isSameDay(date, b);
      if (atStart) {
        isRangeStart = true;
      }
      if (atEnd) {
        isRangeEnd = true;
      }
      if (atStart || atEnd) {
        isSelected = true;
      }
      if (isInClosedRangeDay(date, a, b)) {
        isInRange = true;
      }
    }
    if (state.pendingRangeStart != null && isSameDay(state.pendingRangeStart, date)) {
      isSelected = true;
      isRangeStart = true;
    }
  } else {
    isSelected = /** @type {number[]} */ (state.selectedDates).some((x) => isSameDay(x, date));
  }
  return {
    isSelected,
    isDisabled: isDayDisabled(state, date),
    isToday: isSameDay(date, startOfDayTs(Date.now())),
    isInRange,
    isRangeStart,
    isRangeEnd,
  };
}
