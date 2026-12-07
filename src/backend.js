//import English from "./locales/en.json"
const entities = require('@jetbrains/youtrack-scripting-api/entities');
const {readProjectReminderEntries} = require('./workflowLib/reminderStorage.js');
const {findVisibleIssue, respondWithError} = require('./httpHandlers/requestHelpers.js');
const {createReminder, updateReminder, deleteReminder} = require('./httpHandlers/reminderHandlers.js');

import German from "./locales/de.json"

const languages = new Map()
languages.set("de", German)
//languages.set("en", English)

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
            path: 'createReminder',
            handle: createReminder
        },
        {
            method: 'POST',
            path: 'updateReminder',
            handle: updateReminder
        },
        {
            method: 'POST',
            path: 'deleteReminder',
            handle: deleteReminder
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
                        readProjectReminderEntries(project).forEach((entry) => {
                            const issue = entities.Issue.findById(entry.issueId);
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
