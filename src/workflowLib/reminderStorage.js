function readIssueReminders(issue) {
    return JSON.parse(issue.extensionProperties.activeReminders || '[]');
}

function readProjectReminderEntries(project) {
    return JSON.parse(project.extensionProperties.reminderShortData || '[]');
}

function toProjectReminderEntry(reminder) {
    return {
        issueId: reminder.issueId,
        date: reminder.date,
        time: reminder.time,
        timezone: reminder.timezone,
        isActive: reminder.isActive,
        uuid: reminder.uuid,
    };
}

/** Saves the reminders of an issue and keeps the project entries the scheduler works with in sync. */
function saveIssueReminders(issue, reminders) {
    const previousReminderUuids = readIssueReminders(issue).map((reminder) => reminder.uuid);
    issue.extensionProperties.activeReminders = JSON.stringify(reminders);

    const project = issue.project;
    const entriesOfOtherIssues = readProjectReminderEntries(project)
        .filter((entry) => !previousReminderUuids.includes(entry.uuid));
    const projectEntries = [...entriesOfOtherIssues, ...reminders.map(toProjectReminderEntry)];
    project.extensionProperties.reminderShortData = JSON.stringify(projectEntries);
    // the scheduler only searches projects that are flagged to have reminders
    project.extensionProperties.hasReminders = projectEntries.length > 0 ? true : null;
}

exports.readIssueReminders = readIssueReminders;
exports.readProjectReminderEntries = readProjectReminderEntries;
exports.saveIssueReminders = saveIssueReminders;
