const User = require('../models/User');

// Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD.
// An existing account is never changed, so a password updated in the app stays updated.
module.exports = async function ensureAdmin() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
    if (await User.exists({ email: ADMIN_EMAIL })) return;

    await User.create({
        name: 'System Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin', isVerified: true
    });
    console.log('Admin account created from ADMIN_EMAIL');
};
