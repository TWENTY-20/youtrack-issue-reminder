const {v4: uuidv4} = require('uuid');

// YouTrack workflow runtime has no global crypto, which uuid needs for its random bytes, so I use Math.random() to do the same
function createReminderUuid() {
    const randomBytes = Uint8Array.from({length: 16}, () => Math.floor(Math.random() * 256));
    return uuidv4({random: randomBytes});
}

exports.createReminderUuid = createReminderUuid;
