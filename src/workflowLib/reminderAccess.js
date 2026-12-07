const entities = require('@jetbrains/youtrack-scripting-api/entities');

const APP_ADMIN_PERMISSION = "ADMIN_UPDATE_APP";

function findIssueVisibleTo(issueId, user) {
    const issue = entities.Issue.findById(issueId);
    if (!issue || !issue.isVisibleTo(user)) {
        return null;
    }
    return issue;
}

function canModifyReminder(user, reminder) {
    if (user.hasPermission(APP_ADMIN_PERMISSION)) {
        return true;
    }

    const isCreator = reminder.creatorLogin === user.login;
    if (reminder.onlyCreatorCanEdit) {
        return isCreator;
    }
    if (!reminder.allAssigneesCanEdit) {
        return false;
    }

    const isSelectedUser = reminder.selectedUsers.some((selectedUser) => selectedUser.login === user.login);
    return isCreator || isSelectedUser;
}

exports.findIssueVisibleTo = findIssueVisibleTo;
exports.canModifyReminder = canModifyReminder;
