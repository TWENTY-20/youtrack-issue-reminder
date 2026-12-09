import {z} from 'zod';
import {REPEAT_TIMEFRAMES} from './repeatSchedule.js';

const MAX_SUBJECT_LENGTH = 500;
const MAX_MESSAGE_LENGTH = 10000;
const MAX_SELECTED_USERS = 200;
const MAX_SELECTED_GROUPS = 50;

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

export {newReminderSchema, reminderChangesSchema};
