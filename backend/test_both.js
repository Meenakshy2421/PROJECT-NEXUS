const crypto = require('crypto');
const axios = require('axios');
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

const JWT_SECRET = 'super_secret_jwt_key_here';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(String(JWT_SECRET)).digest('base64').substring(0, 32); 

function decrypt(text) {
  try {
    const textParts = text.split(':');
    const iv = Buffer.from(textParts[0], 'hex');
    const authTag = Buffer.from(textParts[1], 'hex');
    const encryptedText = Buffer.from(textParts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (error) {
    return null;
  }
}

async function run() {
  const account = db.prepare('SELECT * FROM TuyaAccount').get();
  if (!account) return console.log('No account');

  const accessId = account.accessId;
  const accessSecret = decrypt(account.accessSecret);
  const region = account.region;
  const baseUrl = 'https://openapi.tuyain.com';

  const t = Date.now().toString();
  const path = '/v1.0/token';
  const query = 'grant_type=1';
  
  const contentHash = crypto.createHash('sha256').update('').digest('hex');
  const stringToSign = ['GET', contentHash, '', path + '?' + query].join('\n');
  const str = accessId + t + stringToSign;
  const sign = crypto.createHmac('sha256', accessSecret).update(str).digest('hex').toUpperCase();

  try {
    const res = await axios.get(`${baseUrl}${path}?${query}`, {
      headers: { client_id: accessId, sign, t, sign_method: 'HMAC-SHA256', 'Signature-Headers': '' }
    });
    console.log('V3 Result:', res.data);
    
    // Try V1
    const v1Sign = crypto.createHmac('sha256', accessSecret).update(accessId + t).digest('hex').toUpperCase();
    const resV1 = await axios.get(`${baseUrl}${path}?${query}`, {
      headers: { client_id: accessId, sign: v1Sign, t, sign_method: 'HMAC-SHA256' }
    });
    console.log('V1 Result:', resV1.data);

  } catch (err) {
    console.log('Error:', err.message);
  }
}

run();
