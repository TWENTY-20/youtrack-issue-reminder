//import English from "./locales/en.json"
const entities = require('@jetbrains/youtrack-scripting-api/entities');
const {isValidRepeatSchedule} = require('./workflowLib/repeatSchedule.js');

import German from "./locales/de.json"

const languages = new Map()
languages.set("de", German)
//languages.set("en", English)

// The endpoints are global because the profile widget works with reminders of any issue,
// so every endpoint checks access to the issue or project itself instead of relying on an endpoint scope.
function findVisibleIssue(ctx) {
    const issue = entities.Issue.findById(ctx.request.getParameter('issueId'));
    if (!issue || !issue.isVisibleTo(ctx.currentUser)) {
        return null;
    }
    return issue;
}

function respondWithError(ctx, code, message) {
    ctx.response.code = code;
    ctx.response.json({ error: message });
}

exports.httpHandler = {
    endpoints: [
        {
            method: 'GET',
            path: 'translate',
            handle: (ctx) => {
                const lang = ctx.request.getParameter('lang')
                ctx.response.json({translation: languages.get(lang)});
            }
        },
        {
            method: 'POST',
            path: 'saveReminders',
            handle: (ctx) => {
                const body = JSON.parse(ctx.request.body)

                const reminders = JSON.parse(body.value);
                const hasInvalidRepeatSchedule = reminders.some((reminder) => !isValidRepeatSchedule(reminder.repeatSchedule));
                if (hasInvalidRepeatSchedule) {
                    ctx.response.code = 400;
                    ctx.response.json({ error: "Invalid repeat schedule" });
                    return;
                }

                const issueId = ctx.request.getParameter('issueId')
                const issue = entities.Issue.findById(issueId)

                issue.extensionProperties.activeReminders = body.value;

                ctx.response.json({ body: body.value });
            }
        },
        {
            method: 'GET',
            path: 'fetchReminders',
            handle: (ctx) => {
                const issue = findVisibleIssue(ctx);
                if (!issue) {
                    respondWithError(ctx, 404, "Issue not found");
                    return;
                }
                const reminders = issue.extensionProperties.activeReminders;

                try {
                    const parsedReminders = JSON.parse(reminders);
                    ctx.response.json({ result: parsedReminders });
                } catch (error) {
                    console.error("Error parsing reminders:", error);
                    ctx.response.json({ result: [] });
                }
            }
        },
        {
            method: 'POST',
            path: 'saveRemindersProject',
            handle: (ctx) => {
                const body = JSON.parse(ctx.request.body)

                const projectName = ctx.request.getParameter('projectName')
                const project = entities.Project.findByName(projectName)

                const reminderData = JSON.parse(body.value);

                const reminderShort = reminderData.map((reminder) => ({
                    issueId: reminder.issueId,
                    date: reminder.date,
                    time: reminder.time,
                    timezone: reminder.timezone,
                    isActive: reminder.isActive,
                    uuid: reminder.uuid,
                }));

                project.extensionProperties.reminderShortData = JSON.stringify(reminderShort);

                ctx.response.json({ body: project });
            }
        },
        {
            method: 'GET',
            path: 'fetchRemindersProject',
            handle: (ctx) => {
                const projectName = ctx.request.getParameter('projectName')
                const project = entities.Project.findByName(projectName)
                if (!project || !ctx.currentUser.hasPermission('READ_ISSUE', project)) {
                    respondWithError(ctx, 404, "Project not found");
                    return;
                }
                const reminders = project.extensionProperties.reminderShortData;

                try {
                    const parsedReminders = JSON.parse(reminders);
                    ctx.response.json({ result: parsedReminders });
                } catch (error) {
                    console.error("Error parsing reminders:", error);
                    ctx.response.json({ result: [] });
                }
            }
        },
        {
            method: 'GET',
            path: 'fetchIssueUrl',
            handle: (ctx) => {
                const issue = findVisibleIssue(ctx);
                if (!issue) {
                    respondWithError(ctx, 404, "Issue not found");
                    return;
                }

                ctx.response.json({ result: issue.url });
            }
        },
        {
            method: 'POST',
            path: 'saveTranslations',
            handle: (ctx) => {
                try {
                    ctx.globalStorage.extensionProperties.translations = JSON.parse(ctx.request.body);
                    ctx.response.json({ success: true, message: "Translations stored successfully" });
                } catch (error) {
                    console.error("Error saving translations:", error);
                    ctx.response.json({ success: false, error: "Failed to save translations" });
                }
            }
        },
        {
            method: 'POST',
            path: 'setReminderBoolProject',
            handle: (ctx) => {
                const projectName = ctx.request.getParameter('projectName')
                const project = entities.Project.findByName(projectName)
                try {
                    const bodyValue = ctx.request.body
                    project.extensionProperties.hasReminders = bodyValue === "" ? null : bodyValue;
                    ctx.response.json({ success: true, message: "Bool stored successfully" });
                } catch (error) {
                    console.error("Error saving bool:", error);
                    ctx.response.json({ success: false, error: "Failed to save bool" });
                }
            }
        },
        {
            method: 'GET',
            path: 'fetchAllReminders',
            handle: (ctx) => {
                try {
                    const projects = entities.Project.findByExtensionProperties(
                        {
                            hasReminders: true,
                        }
                    )

                    const visibleIssueIds = new Set();
                    projects.forEach((project) => {
                        const reminders = JSON.parse(project.extensionProperties.reminderShortData || '[]');
                        reminders.forEach((reminder) => {
                            const issue = entities.Issue.findById(reminder.issueId);
                            if (issue && issue.isVisibleTo(ctx.currentUser)) {
                                visibleIssueIds.add(issue.id);
                            }
                        });
                    });

                    ctx.response.json({result: [...visibleIssueIds]});
                } catch (error) {
                    console.error("Unexpected error:", error);
                    ctx.response.json({success: false, error: "Unexpected error occurred"});
                }
            }
        }
    ]
};
