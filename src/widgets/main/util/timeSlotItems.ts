import {LocalDateTime} from "./dateTimeInTimeZone.ts";

export interface TimeSlotItem {
    label: string;
    key: string;
    value: string;
}

const MINUTES_PER_SLOT = 15;
const SLOTS_PER_DAY = (24 * 60) / MINUTES_PER_SLOT;

export function buildTimeSlotItems(selectedDate: string, currentDateTime: LocalDateTime): TimeSlotItem[] {
    const isToday = selectedDate === currentDateTime.date;
    const timeSlotItems: TimeSlotItem[] = [];

    for (let i = 0; i < SLOTS_PER_DAY; i++) {
        const totalMinutes = i * MINUTES_PER_SLOT;
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        const timeString = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;

        const isPastTime = isToday && timeString < currentDateTime.time;
        if (!isPastTime) {
            timeSlotItems.push({label: timeString, key: timeString, value: timeString});
        }
    }

    return timeSlotItems;
}
