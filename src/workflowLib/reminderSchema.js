import {z} from 'zod';
import {REPEAT_TIMEFRAMES} from './repeatSchedule.js';
import {
    MAX_MESSAGE_LENGTH,
    MAX_SELECTED_GROUPS,
    MAX_SELECTED_USERS,
    MAX_SUBJECT_LENGTH,
} from '../lib/reminderLimits.ts';

const reminderDateSchema = z.iso.date();
const reminderTimeSchema = z.iso.time({precision: -1});

const repeatScheduleSchema = z.object({
    interval: z.int().nonnegative(),
    timeframe: z.enum(REPEAT_TIMEFRAMES),
});

const selectedUserSchema = z.object({
    key: z.string(),
    label: z.string(),
    login: z.string().min(1),
    avatar: z.string().nullish(),
    email: z.string().nullish(),
});

const selectedGroupSchema = z.object({
    key: z.string(),
    label: z.string().min(1),
    description: z.string().nullish(),
});

const reminderFieldsSchema = z.object({
    subject: z.string().min(1).max(MAX_SUBJECT_LENGTH),
    message: z.string().min(1).max(MAX_MESSAGE_LENGTH),
    date: reminderDateSchema,
    time: reminderTimeSchema,
    timezone: z.string().min(1),
    repeatSchedule: repeatScheduleSchema,
    endRepeatDate: reminderDateSchema.nullish(),
    endRepeatTime: reminderTimeSchema.nullish(),
    selectedUsers: z.array(selectedUserSchema).max(MAX_SELECTED_USERS),
    selectedGroups: z.array(selectedGroupSchema).max(MAX_SELECTED_GROUPS),
    isActive: z.boolean(),
    onlyCreatorCanEdit: z.boolean(),
    allAssigneesCanEdit: z.boolean(),
});

const newReminderSchema = reminderFieldsSchema.extend({
    uuid: z.uuid(),
});

const reminderChangesSchema = reminderFieldsSchema.partial();

function getFieldErrors(validationError) {
    return z.flattenError(validationError).fieldErrors;
}

export {newReminderSchema, reminderChangesSchema, getFieldErrors};
