// bundled with the scheduler so the reminder email does not depend on texts uploaded by a widget
const EMAIL_TRANSLATIONS_BY_LANGUAGE = {
    de: {
        "reminder_sent": "möchte Sie an das Issue",
        "reminder_sent2": "im Projekt",
        "reminder_sent3": "erinnern",
        "subject": "YouTrack Issue Reminder:",
        "subject_textblock": "Betreff:",
        "planned_for": "Geplant für:",
        "rescheduled_for": "Neu geplant für:",
        "rescheduled_for_once": "Einmalig",
        "message": "Nachricht:",
        "issue": "Issue:",
        "notification_footer": "Sie haben diese Benachrichtigung erhalten, da Sie zu einer Erinnerung für dieses Issue hinzugefügt wurden.",
        "recipients_footer": "Alle Empfänger:"
    },
    en: {
        "reminder_sent": "wants to remind you about the issue",
        "reminder_sent2": "in project",
        "reminder_sent3": " ",
        "subject": "YouTrack Issue Reminder:",
        "subject_textblock": "Subject:",
        "planned_for": "Scheduled for:",
        "rescheduled_for": "Rescheduled for:",
        "rescheduled_for_once": "Once",
        "message": "Message:",
        "issue": "Issue:",
        "notification_footer": "You received this notification because you were added to a reminder for this issue.",
        "recipients_footer": "All recipients:"
    }
};

exports.EMAIL_TRANSLATIONS_BY_LANGUAGE = EMAIL_TRANSLATIONS_BY_LANGUAGE;
