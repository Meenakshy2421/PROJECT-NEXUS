
const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');
const axios = require('axios');
const dotenv = require('dotenv');

// Mocking required parts of the system
const dbPath = path.join(__dirname, '../backend/database.sqlite');
const db = new Database(dbPath);

// Crypto utils
const algorithm = 'aes-256-cbc';
const key = crypto.scryptSync('nexus-core-secure-key-2024', 'salt', 32);
const decrypt = (text) => {
    try {
        const [ivHex, encryptedHex] = text.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const encryptedText = Buffer.from(encryptedHex, 'hex');
        const decipher = crypto.createDecipheriv(algorithm, key, iv);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (e) { return text; }
};

// Tuya Service Mock/Instance
class TuyaService {
    constructor(config) {
        this.config = config;
        this.baseURL = config.region === 'us' ? 'https://openapi.tuyaus.com' : 'https://openapi.tuyaus.com';
    }
    async getToken() {
        const t = Date.now().toString();
        const sign = crypto.createHmac('sha256', this.config.accessSecret).update(this.config.accessId + t + 'GET\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n/v1.0/token?grant_type=1').digest('hex').toUpperCase();
        const response = await axios.get(`${this.baseURL}/v1.0/token?grant_type=1`, {
            headers: { client_id: this.config.accessId, sign, t, sign_method: 'HMAC-SHA256' }
        });
        return response.data.result.access_token;
    }
    async removeDevice(deviceId) {
        const token = await this.getToken();
        const t = Date.now().toString();
        const sign = crypto.createHmac('sha256', this.config.accessSecret).update(this.config.accessId + token + t + 'DELETE\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n/v1.0/devices/' + deviceId).digest('hex').toUpperCase();
        const response = await axios.delete(`${this.baseURL}/v1.0/devices/${deviceId}`, {
            headers: { client_id: this.config.accessId, access_token: token, sign, t, sign_method: 'HMAC-SHA256' }
        });
        return response.data;
    }
}

async function performDelete() {
    const deviceId = 'd7755c36-cfac-4fea-97bb-07457aef484e';
    const device = db.prepare('SELECT * FROM Device WHERE id = ?').get(deviceId);
    
    if (!device) {
        console.log('Device already deleted.');
        return;
    }

    console.log(`Found device: ${device.name} (${device.tuyaDeviceId})`);

    const account = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(device.userId);
    if (account) {
        console.log('Found Tuya account. Attempting cloud unpair...');
        const tuya = new TuyaService({
            accessId: account.accessId,
            accessSecret: decrypt(account.accessSecret),
            region: account.region
        });
        try {
            const result = await tuya.removeDevice(device.tuyaDeviceId);
            console.log('Cloud unpair result:', JSON.stringify(result));
        } catch (e) {
            console.log('Cloud unpair failed (expected if ghost):', e.message);
        }
    }

    console.log('Performing local cleanup...');
    db.transaction(() => {
        db.prepare('DELETE FROM SensorHistory WHERE deviceId = ?').run(deviceId);
        db.prepare('DELETE FROM AuditLog WHERE deviceId = ?').run(deviceId);
        db.prepare('DELETE FROM UserDeviceAccess WHERE deviceId = ?').run(deviceId);
        db.prepare('DELETE FROM Automation WHERE triggerDeviceId = ? OR actionDeviceId = ?').run(deviceId, deviceId);
        db.prepare('DELETE FROM Schedule WHERE deviceId = ?').run(deviceId);
        db.prepare('DELETE FROM Device WHERE id = ?').run(deviceId);
    })();

    console.log('Deletion complete.');
}

performDelete();
