import {tz} from "@date-fns/tz";
import {format, isValid, parse} from "date-fns";

const DATE_FORMAT = "yyyy-MM-dd";
const TIME_FORMAT = "HH:mm";

export interface LocalDateTime {
    /** Format YYYY-MM-DD, like ReminderData.date */
    date: string;
    /** Format HH:mm, like ReminderData.time */
    time: string;
}

/**
 * Returns the date and time a clock in the given time zone shows at the given moment.
 * Used to determine "now" in the reminder's time zone.
 */
export function getDateTimeInTimeZone(moment: Date, timeZone: string): LocalDateTime {
    const inTimeZone = {in: tz(timeZone)};

    return {
        date: format(moment, DATE_FORMAT, inTimeZone),
        time: format(moment, TIME_FORMAT, inTimeZone),
    };
}

/**
 * Converts a date and time from one time zone into another,
 * e.g. 12:00 Europe/Berlin into 06:00 America/New_York.
 * Used to show a reminder's time in the viewer's time zone.
 * Returns null if the date, time or source time zone is invalid.
 */
export function convertDateTimeToTimeZone(localDateTime: LocalDateTime, fromTimeZone: string, toTimeZone: string): LocalDateTime | null {
    const moment = parse(
        `${localDateTime.date} ${localDateTime.time}`,
        `${DATE_FORMAT} ${TIME_FORMAT}`,
        new Date(),
        {in: tz(fromTimeZone)},
    );

    if (!isValid(moment)) {
        return null;
    }

    return getDateTimeInTimeZone(moment, toTimeZone);
}
