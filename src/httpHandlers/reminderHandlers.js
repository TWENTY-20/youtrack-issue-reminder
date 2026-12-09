const {newReminderSchema, reminderChangesSchema, getFieldErrors} = require('../workflowLib/reminderSchema.js');
const {canModifyReminder} = require('../workflowLib/reminderAccess.js');
const {readIssueReminders, saveIssueReminders} = require('../workflowLib/reminderStorage.js');
const {findVisibleIssue, respondWithError, respondWithValidationError} = require('./requestHelpers.js');

function createReminder(ctx) {
    const issue = findVisibleIssue(ctx);
    if (!issue) {
        respondWithError(ctx, 404, "Issue not found");
        return;
    }

    const parsedReminder = newReminderSchema.safeParse(ctx.request.json().reminder);
    if (!parsedReminder.success) {
        respondWithValidationError(ctx, "Invalid reminder", getFieldErrors(parsedReminder.error));
        return;
    }
    const reminder = parsedReminder.data;

    const reminders = readIssueReminders(issue);
    const isDuplicateUuid = reminders.some((existingReminder) => existingReminder.uuid === reminder.uuid);
    if (isDuplicateUuid) {
        respondWithError(ctx, 400, "Reminder already exists");
        return;
    }

    const createdReminder = {
        ...reminder,
        // set by the server so nobody can create reminders for another issue or in someone else's name
        issueId: issue.id,
        project: issue.project.name,
        issueUrl: issue.url,
        creatorLogin: ctx.currentUser.login,
        creatorName: ctx.currentUser.fullName,
    };

    saveIssueReminders(issue, [...reminders, createdReminder]);
    ctx.response.json({ result: createdReminder });
}

function updateReminder(ctx) {
    const issue = findVisibleIssue(ctx);
    if (!issue) {
        respondWithError(ctx, 404, "Issue not found");
        return;
    }

    const { uuid, changes } = ctx.request.json();
    const reminders = readIssueReminders(issue);
    const existingReminder = reminders.find((reminder) => reminder.uuid === uuid);
    if (!existingReminder) {
        respondWithError(ctx, 404, "Reminder not found");
        return;
    }
    if (!canModifyReminder(ctx.currentUser, existingReminder)) {
        respondWithError(ctx, 403, "Not allowed to modify this reminder");
        return;
    }

    const parsedChanges = reminderChangesSchema.safeParse(changes);
    if (!parsedChanges.success) {
        respondWithValidationError(ctx, "Invalid reminder changes", getFieldErrors(parsedChanges.error));
        return;
    }

    const updatedReminder = { ...existingReminder, ...parsedChanges.data };

    const updatedReminders = reminders.map((reminder) => {
        if (reminder.uuid === uuid) {
            return updatedReminder;
        }
        return reminder;
    });
    saveIssueReminders(issue, updatedReminders);
    ctx.response.json({ result: updatedReminder });
}

function deleteReminder(ctx) {
    const issue = findVisibleIssue(ctx);
    if (!issue) {
        respondWithError(ctx, 404, "Issue not found");
        return;
    }

    const { uuid } = ctx.request.json();
    const reminders = readIssueReminders(issue);
    const reminderToDelete = reminders.find((reminder) => reminder.uuid === uuid);
    if (!reminderToDelete) {
        respondWithError(ctx, 404, "Reminder not found");
        return;
    }
    if (!canModifyReminder(ctx.currentUser, reminderToDelete)) {
        respondWithError(ctx, 403, "Not allowed to delete this reminder");
        return;
    }

    const remainingReminders = reminders.filter((reminder) => reminder.uuid !== uuid);
    saveIssueReminders(issue, remainingReminders);
    ctx.response.json({ result: uuid });
}

exports.createReminder = createReminder;
exports.updateReminder = updateReminder;
exports.deleteReminder = deleteReminder;
