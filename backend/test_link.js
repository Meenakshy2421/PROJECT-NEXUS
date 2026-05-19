const crypto = require('crypto');
const axios = require('axios');

const accessId = 'gqdqwakya3yk478m3ynn';
const accessSecret = '89d9fa28a00a1265adb665720973674506ae9cbc725dc2749ac70a3187b3089f'; // Manual test secret
const region = 'in';
const baseUrl = 'https://openapi.tuyain.com';

async function testLink() {
  const t = Date.now().toString();
  const path = '/v1.0/token';
  const query = 'grant_type=1';
  
  function generateSignature(method, path, query, body, timestamp, nonce, secret, accessToken = '') {
    const contentHash = crypto.createHash('sha256').update(body).digest('hex');
    const stringToSign = [method.toUpperCase(), contentHash, '', path + (query ? '?' + query : '')].join('\n');
    const str = accessId + accessToken + timestamp + nonce + stringToSign;
    return crypto.createHmac('sha256', secret).update(str).digest('hex').toUpperCase();
  }

  const sign = generateSignature('GET', path, query, '', t, '', accessSecret);
  
  try {
    const response = await axios.get(`${baseUrl}${path}?${query}`, {
      headers: {
        client_id: accessId,
        sign,
        t,
        sign_method: 'HMAC-SHA256',
        nonce: '',
        'Signature-Headers': ''
      }
    });
    console.log('Response:', JSON.stringify(response.data, null, 2));
  } catch (err) {
    console.log('Error:', err.message);
    if (err.response) console.log('Data:', JSON.stringify(err.response.data, null, 2));
  }
}

testLink();
