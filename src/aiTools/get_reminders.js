const entities = require('@jetbrains/youtrack-scripting-api/entities');
const {findIssueVisibleTo} = require('../workflowLib/reminderAccess.js');
const {readIssueReminders, readProjectReminderEntries} = require('../workflowLib/reminderStorage.js');

exports.aiTool = {
    name: 'get',
    description: 'Returns a list of existing reminders. For an specific issue or for all.',
    inputSchema: {
        type: 'object',
        properties: {
            issueId: {
                type: 'string',
                description: 'The ID of an issue, if not provided, reminders for all issues will be returned'
            }
        },
        required: []
    },
    annotations: {
        title: 'Find reminders',
        readOnlyHint: true,
    },
    execute: (ctx) => {
        if (ctx.arguments.issueId) {
            const issue = findIssueVisibleTo(ctx.arguments.issueId, ctx.currentUser);
            if (!issue) return "Issue not found.";
            const reminders = readIssueReminders(issue);
            if (reminders.length > 0) {
                return reminders;
            } else return "This issue has no reminders."
        } else {
            const visibleReminders = getAllReminders(ctx.currentUser);
            if (!visibleReminders || visibleReminders.length === 0) {
                return "No reminders found.";
            }
            return visibleReminders;
        }
    }
};

function getAllReminders(currentUser) {
    try {
        const projects = entities.Project.findByExtensionProperties({hasReminders: true})
        let resultArray = [];
        projects.forEach((project) => {
            const visibleEntries = readProjectReminderEntries(project)
                .filter((entry) => findIssueVisibleTo(entry.issueId, currentUser) !== null);
            resultArray.push(...visibleEntries);
        });
        return resultArray;
    } catch {
        return undefined
    }
}
