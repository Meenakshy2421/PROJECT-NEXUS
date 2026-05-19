const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

async function resetPassword() {
    const email = 'meenakshy2421@gmail.com';
    const newPassword = 'password123';
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    try {
        const result = db.prepare('UPDATE User SET passwordHash = ? WHERE email = ?').run(passwordHash, email);
        if (result.changes > 0) {
            console.log(`Password for ${email} has been reset to: ${newPassword}`);
        } else {
            console.log(`User ${email} not found.`);
        }
    } catch (error) {
        console.error('Error updating password:', error);
    } finally {
        db.close();
    }
}

resetPassword();
