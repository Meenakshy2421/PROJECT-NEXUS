
const crypto = require('crypto');
const axios = require('axios');

async function directCloudUnpair() {
    const accessId = 'gqdqwakya3yk478m3ynn';
    const accessSecret = '3e68212177ca4e22aca863645f8b0537'; // Decrypted manually
    const baseURL = 'https://openapi.tuyaus.com';

    const devices = [
        'd739f313dec26e802eydu9', // Human motion sensors
        'd7e951f15a96e67202fadu'  // Terperature and Humdity
    ];

    async function getToken() {
        const t = Date.now().toString();
        const method = 'GET';
        const url = '/v1.0/token?grant_type=1';
        const sign = crypto.createHmac('sha256', accessSecret).update(accessId + t + method + '\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n' + url).digest('hex').toUpperCase();
        const response = await axios.get(`${baseURL}${url}`, {
            headers: { client_id: accessId, sign, t, sign_method: 'HMAC-SHA256' }
        });
        return response.data.result.access_token;
    }

    const token = await getToken();

    for (const deviceId of devices) {
        console.log(`Unpairing ${deviceId}...`);
        const t = Date.now().toString();
        const method = 'DELETE';
        const url = `/v1.0/devices/${deviceId}`;
        const sign = crypto.createHmac('sha256', accessSecret).update(accessId + token + t + method + '\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n' + url).digest('hex').toUpperCase();
        try {
            const response = await axios.delete(`${baseURL}${url}`, {
                headers: { client_id: accessId, access_token: token, sign, t, sign_method: 'HMAC-SHA256' }
            });
            console.log(`Result for ${deviceId}:`, JSON.stringify(response.data));
        } catch (e) {
            console.log(`Error for ${deviceId}:`, e.message);
        }
    }
}

directCloudUnpair();
