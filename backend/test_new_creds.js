const crypto = require('crypto');
const axios = require('axios');

const accessId = 'gqdqwakya3yk478m3ynn';
const accessSecret = '3e68212177ca4e22aca863645f8b0537'; 
const region = 'in';
const baseUrl = 'https://openapi.tuyain.com';

async function testNewLink() {
  const t = Date.now().toString();
  const path = '/v1.0/token';
  const query = 'grant_type=1';
  
  const contentHash = crypto.createHash('sha256').update('').digest('hex');
  const stringToSign = ['GET', contentHash, '', path + '?' + query].join('\n');
  const str = accessId + t + stringToSign;
  const sign = crypto.createHmac('sha256', accessSecret).update(str).digest('hex').toUpperCase();

  try {
    const response = await axios.get(`${baseUrl}${path}?${query}`, {
      headers: {
        client_id: accessId,
        sign,
        t,
        sign_method: 'HMAC-SHA256',
        'Signature-Headers': ''
      }
    });
    console.log('New Credentials Result:', JSON.stringify(response.data, null, 2));
  } catch (err) {
    console.log('Error:', err.message);
  }
}

testNewLink();
