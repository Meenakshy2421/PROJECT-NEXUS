
const crypto = require('crypto');

const encrypted = 'b8bc7621b63eeefb9ad9653935ba7547:ee00e8ac194a41558a286b2c5570f73c:89d9fa28a00a1265adb665720973674506ae9cbc725dc2749ac70a3187b3089f';

const keys = [
    'super_secret_jwt_key_here',
    'secret',
    'nexus',
    'project-nexus',
    'admin',
    'nexus-core'
];

for (const k of keys) {
    try {
        const ENCRYPTION_KEY = crypto.createHash('sha256').update(String(k)).digest('base64').substring(0, 32);
        const textParts = encrypted.split(':');
        const iv = Buffer.from(textParts[0], 'hex');
        const authTag = Buffer.from(textParts[1], 'hex');
        const encryptedText = Buffer.from(textParts[2], 'hex');
        const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY), iv);
        decipher.setAuthTag(authTag);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        console.log(`Key found: ${k}`);
        console.log(`Decrypted secret: ${decrypted.toString()}`);
        break;
    } catch (e) {
        console.log(`Key failed: ${k}`);
    }
}
