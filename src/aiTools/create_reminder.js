const {findIssueVisibleTo} = require('../workflowLib/reminderAccess.js');
const {readIssueReminders, saveIssueReminders} = require('../workflowLib/reminderStorage.js');
const {newReminderSchema, getFieldErrors} = require('../workflowLib/reminderSchema.js');
const {createReminderUuid} = require('../workflowLib/reminderUuid.js');

exports.aiTool = {
    name: 'add',
    description: 'Adds a reminder to an issue for specific time and date.',
    inputSchema: {
        type: 'object',
        properties: {
            issueId: {
                type: 'string',
                description: 'The ID of the issue'
            },
            time: {
                type: 'string',
                description: 'The time to remind the issue in the format HH:mm (e.g., 14:00)'
            },
            date: {
                type: 'string',
                description: 'The date to remind the issue in the format YYYY-MM-DD (e.g., 2023-12-31)'
            },
            text: {
                type: 'string',
                description: 'The text to remind the issue with'
            }
        },
        required: ['issueId', 'time', 'date', 'text']
    },
    annotations: {
        title: 'Add Issue Reminder',
        readOnlyHint: false,
    },
    execute: (ctx) => {
        const issue = findIssueVisibleTo(ctx.arguments.issueId, ctx.currentUser);
        if (!issue) {
            return "Issue not found.";
        }

        const parsedReminder = newReminderSchema.safeParse({
            "uuid": createReminderUuid(),
            "subject": ctx.arguments.text,
            "date": ctx.arguments.date,
            "time": ctx.arguments.time,
            "repeatSchedule": {
                "interval": 0,
                "timeframe": "day"
            },
            "selectedUsers": [
                {
                    "key": ctx.currentUser.login,
                    "label": ctx.currentUser.login,
                    "login": ctx.currentUser.login,
                    "avatar": ctx.currentUser.avatarUrl,
                    "email": ctx.currentUser.email
                }
            ],
            "selectedGroups": [],
            "message": ctx.arguments.text,
            "isActive": true,
            "timezone": ctx.currentUser.timeZoneId,
            "onlyCreatorCanEdit": true,
            "allAssigneesCanEdit": false,
            "endRepeatDate": null,
            "endRepeatTime": null
        });
        if (!parsedReminder.success) {
            return `Invalid reminder: ${JSON.stringify(getFieldErrors(parsedReminder.error))}`;
        }

        const reminder = {
            ...parsedReminder.data,
            "issueId": issue.id,
            "project": issue.project.name,
            "issueUrl": issue.url,
            "creatorLogin": ctx.currentUser.login,
            "creatorName": ctx.currentUser.fullName,
        };

        const currentReminders = readIssueReminders(issue);
        saveIssueReminders(issue, [...currentReminders, reminder]);
        return "Reminder added successfully."
    }
};

