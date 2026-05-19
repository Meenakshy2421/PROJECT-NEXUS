
const crypto = require('crypto');
const axios = require('axios');

async function findCorrectRegion() {
    const accessId = 'gqdqwakya3yk478m3ynn';
    const accessSecret = '3e68212177ca4e22aca863645f8b0537';
    
    const regions = {
        'us': 'https://openapi.tuyaus.com',
        'eu': 'https://openapi.tuyaeu.com',
        'in': 'https://openapi.tuyain.com',
        'cn': 'https://openapi.tuyacn.com'
    };

    for (const [code, url] of Object.entries(regions)) {
        console.log(`Testing region: ${code} (${url})...`);
        const t = Date.now().toString();
        const apiPath = '/v1.0/token?grant_type=1';
        const sign = crypto.createHmac('sha256', accessSecret).update(accessId + t + 'GET\ne3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n\n' + apiPath).digest('hex').toUpperCase();
        
        try {
            const response = await axios.get(`${url}${apiPath}`, {
                headers: { client_id: accessId, sign, t, sign_method: 'HMAC-SHA256' },
                timeout: 3000
            });
            if (response.data.success) {
                console.log(`✅ SUCCESS: Region ${code} is correct!`);
                return code;
            } else {
                console.log(`❌ FAILED: ${code} - ${response.data.msg}`);
            }
        } catch (e) {
            console.log(`❌ ERROR: ${code} - ${e.message}`);
        }
    }
    return null;
}

findCorrectRegion().then(code => {
    if (code) console.log(`FINAL_RESULT: ${code}`);
});
