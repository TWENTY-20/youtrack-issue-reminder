const REPEAT_TIMEFRAMES = ["day", "week", "month", "year"];

/**
 * Returns true for an interval of 0 (no repeat) or a whole number of at least 1 with a known timeframe.
 * Reminders are stored through app endpoints, so the values cannot be trusted to come from the widget.
 */
function isValidRepeatSchedule(repeatSchedule) {
    const isNoRepeat = !repeatSchedule || repeatSchedule.interval === 0;
    if (isNoRepeat) {
        return true;
    }

    const isWholeInterval = Number.isInteger(repeatSchedule.interval) && repeatSchedule.interval >= 1;
    return isWholeInterval && REPEAT_TIMEFRAMES.includes(repeatSchedule.timeframe);
}

exports.REPEAT_TIMEFRAMES = REPEAT_TIMEFRAMES;
exports.isValidRepeatSchedule = isValidRepeatSchedule;
