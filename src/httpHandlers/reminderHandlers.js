const {isValidRepeatSchedule} = require('../workflowLib/repeatSchedule.js');
const {canModifyReminder} = require('../workflowLib/reminderAccess.js');
const {readIssueReminders, saveIssueReminders} = require('../workflowLib/reminderStorage.js');
const {findVisibleIssue, respondWithError} = require('./requestHelpers.js');

function createReminder(ctx) {
    const issue = findVisibleIssue(ctx);
    if (!issue) {
        respondWithError(ctx, 404, "Issue not found");
        return;
    }

    const { reminder } = ctx.request.json();
    if (!isValidRepeatSchedule(reminder.repeatSchedule)) {
        respondWithError(ctx, 400, "Invalid repeat schedule");
        return;
    }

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

    const updatedReminder = {
        ...existingReminder,
        ...changes,
        // identity and authorship stay as they were created
        uuid: existingReminder.uuid,
        issueId: existingReminder.issueId,
        project: existingReminder.project,
        issueUrl: existingReminder.issueUrl,
        creatorLogin: existingReminder.creatorLogin,
        creatorName: existingReminder.creatorName,
    };
    if (!isValidRepeatSchedule(updatedReminder.repeatSchedule)) {
        respondWithError(ctx, 400, "Invalid repeat schedule");
        return;
    }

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
