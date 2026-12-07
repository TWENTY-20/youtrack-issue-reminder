import YTApp, {host} from "../../lib/youTrackApp.ts";
import {ReminderData} from "./types.ts";

export async function saveReminder(data: ReminderData, issueId?: string) {
    await host.fetchApp(`backend/createReminder`, {
        method: 'POST',
        query: {issueId: issueId || YTApp.entity.id},
        body: {reminder: data},
    });
}

export async function updateReminders(reminderId: string, updates: Partial<ReminderData>, issueId?: string): Promise<void> {
    await host.fetchApp(`backend/updateReminder`, {
        method: 'POST',
        query: {issueId: issueId || YTApp.entity.id},
        body: {uuid: reminderId, changes: updates},
    });
}

export async function fetchReminders(issueId?: string): Promise<ReminderData[]> {
    try {
        const idToFetch = issueId ?? YTApp.entity.id;

        const response = await host.fetchApp<{ result: ReminderData[] | null }>(
            "backend/fetchReminders",
            { query: { issueId: idToFetch } },
        );

        return response.result ?? [];
    } catch (error) {
        console.error("Error fetching reminders:", error);
        return [];
    }
}

export async function removeReminder(reminderId: string, issueId?: string): Promise<void> {
    await host.fetchApp(`backend/deleteReminder`, {
        method: 'POST',
        query: {issueId: issueId || YTApp.entity.id},
        body: {uuid: reminderId},
    });
}

export async function uploadTranslations(translations: Record<string, any>): Promise<void> {
    try {
        await host.fetchApp("backend/saveTranslations", {
            method: "POST",
            body: JSON.stringify(translations),
        });
    } catch (error) {
        console.error("Error uploading translations:", error);
    }
}

export async function fetchIssueUrl(issueId?: string): Promise<string | undefined> {
    try {
        const idToFetch = issueId ?? YTApp.entity.id;

        const response = await host.fetchApp<{ result: string }>("backend/fetchIssueUrl", {
            method: "GET",
            query: { issueId: idToFetch },
        });

        return response.result;
    } catch (error) {
        console.error("Error fetching issue url:", error);
        return undefined;
    }
}
