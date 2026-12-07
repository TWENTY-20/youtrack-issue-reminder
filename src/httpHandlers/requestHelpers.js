const entities = require('@jetbrains/youtrack-scripting-api/entities');

// The endpoints are global because the profile widget works with reminders of any issue,
// so every endpoint checks access to the issue itself instead of relying on an endpoint scope.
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

exports.findVisibleIssue = findVisibleIssue;
exports.respondWithError = respondWithError;
