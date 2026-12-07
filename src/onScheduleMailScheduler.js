const entities = require('@jetbrains/youtrack-scripting-api/entities');
const dateTime = require('@jetbrains/youtrack-scripting-api/date-time');
const notifications = require('@jetbrains/youtrack-scripting-api/notifications');
const {isValidRepeatSchedule} = require('./workflowLib/repeatSchedule.js');

const REMINDER_DATE_TIME_FORMAT = "yyyy-MM-dd HH:mm";
// upper bound for skipping missed occurrences, a daily reminder covers about 27 years
const MAX_RESCHEDULE_STEPS = 10000;

function getReminderTimestamp(date, time, timeZone) {
    return dateTime.parse(`${date} ${time}`, REMINDER_DATE_TIME_FORMAT, timeZone);
}

function formatReminderTimeForRecipient(date, time, reminderTimeZone, recipientTimeZone) {
    const reminderTimestamp = getReminderTimestamp(date, time, reminderTimeZone);
    const recipientTime = dateTime.format(reminderTimestamp, REMINDER_DATE_TIME_FORMAT, recipientTimeZone);
    return `${recipientTime} (${recipientTimeZone})`;
}

function getSearchExpression() {
    const projects = entities.Project.findByExtensionProperties(
        {
            hasReminders: true,
        }
    );

    let resultArray = [];
    projects.forEach((project) => {
        const reminders = JSON.parse(project.extensionProperties.reminderShortData || '[]');
        reminders
            .filter((reminder) => reminder.isActive)
            .forEach((reminder) => {
                try {
                    const reminderTimestamp = getReminderTimestamp(reminder.date, reminder.time, reminder.timezone);

                    if (reminderTimestamp <= Date.now()) {
                        const issue = entities.Issue.findById(reminder.issueId);
                        if (issue) {
                            resultArray.push({ id: issue.id });
                        }
                    }
                } catch (error) {
                    console.error(`Skipping reminder ${reminder.uuid} of issue ${reminder.issueId} in project ${project.name}: ${error}`);
                }
            });
    });

    const emptyResultQuery = 'created: Tomorrow';
    if (resultArray.length === 0) return emptyResultQuery;

    const issueIds = [...new Set(resultArray.map((issue) => issue.id))];
    return 'issue ID: ' + issueIds.join(", ");
}

exports.rule = entities.Issue.onSchedule({
    title: 'Reminder Email Scheduler with Time Zone Support',
    search: getSearchExpression,
    cron: "2 0/15 * * * ?",
    guard: () => true,
    action: (ctx) => {
        const reminders = JSON.parse(ctx.issue.extensionProperties.activeReminders || '[]');
        const activatedReminders = reminders.filter((reminder) => reminder.isActive);
        logDebug(ctx, `${ctx.issue.id}: ${activatedReminders.length} active reminder(s)`);

        if (activatedReminders.length === 0) {
            return;
        }

        activatedReminders.forEach((reminder) => {
            try {
                let recipients = new Set();

                (reminder.selectedUsers || []).forEach((user) => {
                    if (user.login) {
                        recipients.add(user.login);
                    }
                });

                (reminder.selectedGroups || []).forEach((group) => {
                    const groupEntity = entities.UserGroup.findByName(group.label);
                    if (groupEntity) {
                        groupEntity.users.forEach((user) => {
                            if (user.login) {
                                recipients.add(user.login);
                            }
                        });
                    }
                });

                const reminderTimestamp = getReminderTimestamp(reminder.date, reminder.time, reminder.timezone);
                const now = Date.now();

                if (reminder.endRepeatDate && reminder.endRepeatTime) {
                    const endTimestamp = getReminderTimestamp(reminder.endRepeatDate, reminder.endRepeatTime, reminder.timezone);

                    if (now > endTimestamp) {
                        deactivateReminder(ctx, reminder.uuid);
                        return;
                    }
                }

                logDebug(ctx, `${ctx.issue.id}: reminder ${reminder.uuid} planned for ${reminder.date} ${reminder.time} (${reminder.timezone}), now ${dateTime.format(now, REMINDER_DATE_TIME_FORMAT, reminder.timezone)}, ${recipients.size} recipient(s)`);

                if (reminderTimestamp > now) {
                    return;
                }

                // resolved once per reminder, per recipient this grows quadratically with large groups
                const mailDetails = {
                    recipientNames: getRecipientNames(recipients),
                    nextReminder: calculateNextReminderDate(ctx, reminder),
                };

                recipients.forEach((user) => {
                    try {
                        sendMail(ctx, user, reminder, mailDetails);
                    } catch (error) {
                        console.error(`Skipping recipient ${user} of reminder ${reminder.uuid} on ${ctx.issue.id}: ${error}`);
                    }
                });
                handleRepeatSchedule(ctx, reminder);
            } catch (error) {
                console.error(`Skipping reminder ${reminder.uuid} of issue ${ctx.issue.id}: ${error}`);
            }
        });
    },
    requirements: {},
});

function logDebug(ctx, message) {
    if (ctx.settings.debugLogging) {
        console.log(message);
    }
}

function getTranslation(ctx, key, language) {
    const translations = JSON.parse(ctx.globalStorage.extensionProperties.translations || '{}');

    if (translations[language] && translations[language][key]) {
        return translations[language][key];
    }

    return translations["en"] && translations["en"][key] ? translations["en"][key] : key;
}


function getRecipientNames(recipientLogins) {
    const recipientNames = [];
    recipientLogins.forEach((recipientLogin) => {
        const recipient = entities.User.findByLogin(recipientLogin);
        if (recipient) {
            recipientNames.push(recipient.fullName);
        }
    });
    return recipientNames;
}

function sendMail(ctx, user, reminder, mailDetails) {
    const issue = ctx.issue;
    const userEntity = entities.User.findByLogin(user);

    if (!userEntity || !userEntity.email) {
        console.warn(`Skipping reminder ${reminder.uuid}: user ${user} has no email`);
        return;
    }

    const userEmail = userEntity.email;
    let userLanguage = userEntity.language;

    if(userLanguage === "Deutsch") {
        userLanguage = "de";
    } else {
        userLanguage = "en";
    }

    const recipientTimeZone = userEntity.timeZoneId;
    const plannedForText = formatReminderTimeForRecipient(reminder.date, reminder.time, reminder.timezone, recipientTimeZone);

    const {recipientNames, nextReminder} = mailDetails;

    const rescheduledForText = nextReminder
        ? `<p style="margin-bottom: 10px;">
          <strong>${getTranslation(ctx, "rescheduled_for", userLanguage)}</strong> ${formatReminderTimeForRecipient(nextReminder.date, nextReminder.time, reminder.timezone, recipientTimeZone)}
       </p>`
        : "";


    const text =
        `<div style="font-family: sans-serif; color: #333; max-width: 600px; word-wrap: break-word;">
            <div style="margin-bottom: 10px; display: flex; flex-wrap: wrap; border-bottom: 1px solid #ddd; padding-bottom: 10px; gap: 10px;">
                <p style="margin-bottom: 10px;"><b>${reminder.creatorName}</b> ${getTranslation(ctx, "reminder_sent", userLanguage)} <a href="${issue.url}" style="color: #000000; text-decoration: none;"><b>${issue.id}</b></a> ${getTranslation(ctx, "reminder_sent2", userLanguage)} <b>${issue.project.name}</b> ${getTranslation(ctx, "reminder_sent3", userLanguage)}</p>
            </div>
        
            <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; border: 1px solid #ddd;">
                <div style="margin-top: 5px; font-size: 13px;">
                    <p style="margin-bottom: 10px;"><strong>${getTranslation(ctx, "issue", userLanguage)}</strong> <a href="${issue.url}" style="color: #0057b7; text-decoration: none;">${issue.id}</a> (${issue.summary})</p>
                    <p style="margin-bottom: 10px;"><strong>${getTranslation(ctx, "subject_textblock", userLanguage)}</strong> ${reminder.subject}</p>
                    <p style="margin-bottom: 10px;"><strong>${getTranslation(ctx, "message", userLanguage)}</strong> ${reminder.message}</p>
                    <p style="margin-bottom: 10px;"><strong>${getTranslation(ctx, "planned_for", userLanguage)}</strong> ${plannedForText}</p>
                    ${rescheduledForText}
                    <p style="margin-bottom: 10px;"><strong>${getTranslation(ctx, "recipients_footer", userLanguage)}</strong> ${recipientNames.join(", ")}</p>               
                </div>
            </div>
        
            <div style="margin-top: 15px; font-size: 12px; color: #888; border-top: 1px solid #ddd; padding-top: 10px;">
                ${getTranslation(ctx, "notification_footer", userLanguage)}
            </div>     
        
            <style>
                @media (max-width: 600px) {
                    div {
                        max-width: 100%;
                    }
                    p {
                        font-size: 14px;
                        word-wrap: break-word;
                    }
                }
            </style>
        </div>`;

    const message = {
        fromName: "Issue Reminder",
        to: [userEmail],
        subject: `${getTranslation(ctx, "subject", userLanguage)} ${reminder.subject}`,
        headers: { 'X-Custom-Header': 'Reminder Notification' },
        body: text
    };

    try {
        notifications.sendEmail(message, issue);
        logDebug(ctx, `${issue.id}: email sent to ${user} for reminder ${reminder.uuid}`);
    } catch (e) {
        console.error(`sendEmail failed for ${userEmail} on ${issue && issue.id}: ${e && e.message}`);
    }
}

function calculateNextReminderDate(ctx, reminder) {
    const repeatInterval = reminder.repeatSchedule?.interval || 0;
    const timeframe = reminder.repeatSchedule?.timeframe || 'day';

    if (repeatInterval === 0) {
        return null;
    }

    if (!isValidRepeatSchedule({interval: repeatInterval, timeframe})) {
        throw new Error(`Invalid repeat schedule ${JSON.stringify(reminder.repeatSchedule)}`);
    }

    // skips occurrences missed while no emails were sent, otherwise each one would send its own email on the next runs
    let nextDate = reminder.date;
    let rescheduleSteps = 0;
    do {
        nextDate = addRepeatInterval(nextDate, reminder.time, repeatInterval, timeframe);
        rescheduleSteps++;
        if (rescheduleSteps > MAX_RESCHEDULE_STEPS) {
            throw new Error(`No upcoming date found for repeat schedule ${JSON.stringify(reminder.repeatSchedule)} from ${reminder.date}`);
        }
    } while (getReminderTimestamp(nextDate, reminder.time, reminder.timezone) <= Date.now());

    return {
        date: nextDate,
        time: reminder.time,
    };
}

function addRepeatInterval(date, time, repeatInterval, timeframe) {
    const currentReminderDate = new Date(`${date}T${time}:00Z`);

    switch (timeframe) {
        case 'day':
            currentReminderDate.setUTCDate(currentReminderDate.getUTCDate() + repeatInterval);
            break;
        case 'week':
            currentReminderDate.setUTCDate(currentReminderDate.getUTCDate() + repeatInterval * 7);
            break;
        case 'month':
            currentReminderDate.setUTCMonth(currentReminderDate.getUTCMonth() + repeatInterval);
            break;
        case 'year':
            currentReminderDate.setUTCFullYear(currentReminderDate.getUTCFullYear() + repeatInterval);
            break;
        default:
            throw new Error(`Unsupported timeframe: ${timeframe}`);
    }

    return currentReminderDate.toISOString().split('T')[0];
}

function handleRepeatSchedule(ctx, reminder) {
    const repeatInterval = reminder.repeatSchedule?.interval || 0;

    if (repeatInterval > 0) {
        const nextReminder = calculateNextReminderDate(ctx, reminder);

        const reminders = JSON.parse(ctx.issue.extensionProperties.activeReminders || '[]');
        const filteredReminders = reminders.filter((r) => r.uuid !== reminder.uuid);

        const formData = {
            ...reminder,
            date: nextReminder.date,
            time: reminder.time,
        };

        const updatedReminders = [...filteredReminders, formData];
        ctx.issue.extensionProperties.activeReminders = JSON.stringify(updatedReminders);

        const reminderShort = JSON.parse(ctx.issue.project.extensionProperties.reminderShortData || '[]');
        const filteredRemindersShort = reminderShort.filter((r) => r.uuid !== reminder.uuid);

        const shortReminder = {
            issueId: reminder.issueId,
            date: nextReminder.date,
            time: reminder.time,
            timezone: reminder.timezone,
            isActive: reminder.isActive,
            uuid: reminder.uuid,
        };

        const updatedShortReminders = [...filteredRemindersShort, shortReminder];
        ctx.issue.project.extensionProperties.reminderShortData = JSON.stringify(updatedShortReminders);

        // console.log(`Reminder for issue ${ctx.issue.id} rescheduled to ${nextReminder.date} ${nextReminder.time}`);
    } else {
        deactivateReminder(ctx, reminder.uuid);
    }
}

function deactivateReminder(ctx, reminderId) {
    const reminders = JSON.parse(ctx.issue.extensionProperties.activeReminders || '[]');
    const updatedReminders = reminders.map((reminder) =>
        reminder.uuid === reminderId ? { ...reminder, isActive: false } : reminder
    );
    ctx.issue.extensionProperties.activeReminders = JSON.stringify(updatedReminders);

    const remindersShort = JSON.parse(ctx.issue.project.extensionProperties.reminderShortData || '[]');

    const updatedShortReminders = remindersShort.map((reminder) =>
        reminder.uuid === reminderId
            ? {
                issueId: reminder.issueId,
                date: reminder.date,
                time: reminder.time,
                timezone: reminder.timezone,
                isActive: false,
                uuid: reminder.uuid,
            }
            : {
                issueId: reminder.issueId,
                date: reminder.date,
                time: reminder.time,
                timezone: reminder.timezone,
                isActive: reminder.isActive,
                uuid: reminder.uuid,
            }
    );

    ctx.issue.project.extensionProperties.reminderShortData = JSON.stringify(updatedShortReminders);

    //console.log(`Reminder with ID ${reminderId} has been deactivated.`);
}
