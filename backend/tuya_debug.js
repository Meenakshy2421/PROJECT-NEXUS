const crypto = require('crypto');
const axios = require('axios');

// Decryption logic from crypto.ts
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

const accessId = 'gqdqwakya3yk478m3ynn';
const encryptedSecret = 'b8bc7621b63eeefb9ad9653935ba7547:ee00e8ac194a41558a286b2c5570f73c:89d9fa28a00a1265adb665720973674506ae9cbc725dc2749ac70a3187b3089f';
const accessSecret = decrypt(encryptedSecret);
const deviceId = 'd7e951f15a96e67202fadu';
const regions = {
  in: 'https://openapi.tuyain.com',
  eu: 'https://openapi.tuyaeu.com',
  us: 'https://openapi.tuyaus.com'
};

async function testRegion(region, baseUrl) {
  console.log(`\n--- Testing Region: ${region} (${baseUrl}) ---`);
  
  function getSignature(method, path, query = '', body = '', t, token = '') {
    const contentHash = crypto.createHash('sha256').update(body).digest('hex');
    const stringToSign = [method, contentHash, '', path + (query ? '?' + query : '')].join('\n');
    const str = accessId + token + t + '' + stringToSign;
    return crypto.createHmac('sha256', accessSecret).update(str).digest('hex').toUpperCase();
  }

  try {
    // 1. Get Token
    const t = Date.now().toString();
    const tokenPath = '/v1.0/token';
    const tokenQuery = 'grant_type=1';
    const tokenSign = getSignature('GET', tokenPath, tokenQuery, '', t);
    
    console.log('Fetching token...');
    const tokenRes = await axios.get(`${baseUrl}${tokenPath}?${tokenQuery}`, {
      headers: { client_id: accessId, sign: tokenSign, t, sign_method: 'HMAC-SHA256' }
    });

    if (!tokenRes.data.success) {
      console.log(`Token failed: ${tokenRes.data.msg} (Code: ${tokenRes.data.code})`);
      return;
    }

    const token = tokenRes.data.result.access_token;
    console.log('Token success!');

    // 2. Try Standard Device Info
    const devPath = `/v1.0/devices/${deviceId}`;
    const t2 = Date.now().toString();
    const devSign = getSignature('GET', devPath, '', '', t2, token);
    
    console.log(`Trying standard lookup: ${devPath}`);
    const devRes = await axios.get(`${baseUrl}${devPath}`, {
      headers: { client_id: accessId, sign: devSign, t: t2, sign_method: 'HMAC-SHA256', access_token: token }
    });
    console.log(`Standard Result: ${JSON.stringify(devRes.data)}`);

    // 3. Try iot-03 Device Info
    const iotPath = `/v1.0/iot-03/devices/${deviceId}`;
    const t3 = Date.now().toString();
    const iotSign = getSignature('GET', iotPath, '', '', t3, token);
    
    console.log(`Trying iot-03 lookup: ${iotPath}`);
    const iotRes = await axios.get(`${baseUrl}${iotPath}`, {
      headers: { client_id: accessId, sign: iotSign, t: t3, sign_method: 'HMAC-SHA256', access_token: token }
    });
    console.log(`iot-03 Result: ${JSON.stringify(iotRes.data)}`);

  } catch (err) {
    console.log(`Error: ${err.message}`);
    if (err.response) console.log(`Response: ${JSON.stringify(err.response.data)}`);
  }
}

async function run() {
  await testRegion('in', regions.in);
  await testRegion('eu', regions.eu);
  await testRegion('us', regions.us);
}

run();
