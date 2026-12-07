const APP_ADMIN_PERMISSION = "ADMIN_UPDATE_APP";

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

exports.canModifyReminder = canModifyReminder;
