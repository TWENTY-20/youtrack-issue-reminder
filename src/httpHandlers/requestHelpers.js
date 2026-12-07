const {findIssueVisibleTo} = require('../workflowLib/reminderAccess.js');

// The endpoints are global because the profile widget works with reminders of any issue,
// so every endpoint checks access to the issue itself instead of relying on an endpoint scope.
function findVisibleIssue(ctx) {
    return findIssueVisibleTo(ctx.request.getParameter('issueId'), ctx.currentUser);
}

function respondWithError(ctx, code, message) {
    ctx.response.code = code;
    ctx.response.json({ error: message });
}

exports.findVisibleIssue = findVisibleIssue;
exports.respondWithError = respondWithError;
