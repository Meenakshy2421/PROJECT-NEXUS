
const crypto = require('crypto');
const axios = require('axios');

async function crossRegionDelete() {
    const accessId = 'gqdqwakya3yk478m3ynn';
    const accessSecret = '3e68212177ca4e22aca863645f8b0537';
    
    const regions = {
        'in': 'https://openapi.tuyain.com',
        'eu': 'https://openapi.tuyaeu.com',
        'us': 'https://openapi.tuyaus.com'
    };

    const devices = [
        'd739f313dec26e802eydu9', // Human motion sensors
        'd7e951f15a96e67202fadu'  // Terperature and Humdity
    ];

    for (const [code, url] of Object.entries(regions)) {
        console.log(`\n--- Testing Deletion via Region: ${code} ---`);
        
        try {
            const t = Date.now().toString();
            const tokenPath = '/v1.0/token?grant_type=1';
            const tokenSign = crypto.createHmac('sha256', accessSecret).update(accessId + t + 'GET\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n' + tokenPath).digest('hex').toUpperCase();
            
            const tokenRes = await axios.get(`${url}${tokenPath}`, {
                headers: { client_id: accessId, sign: tokenSign, t, sign_method: 'HMAC-SHA256' }
            });

            if (!tokenRes.data.success) {
                console.log(`   Token Failed for ${code}: ${tokenRes.data.msg}`);
                continue;
            }

            const token = tokenRes.data.result.access_token;

            for (const deviceId of devices) {
                const dt = Date.now().toString();
                const delPath = `/v1.0/devices/${deviceId}`;
                const delSign = crypto.createHmac('sha256', accessSecret).update(accessId + token + dt + 'DELETE\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n' + delPath).digest('hex').toUpperCase();
                
                const delRes = await axios.delete(`${url}${delPath}`, {
                    headers: { client_id: accessId, access_token: token, sign: delSign, t: dt, sign_method: 'HMAC-SHA256' }
                });

                console.log(`   Device ${deviceId} deletion result: ${JSON.stringify(delRes.data)}`);
            }
        } catch (e) {
            console.log(`   Error in region ${code}: ${e.message}`);
        }
    }
}

crossRegionDelete();
