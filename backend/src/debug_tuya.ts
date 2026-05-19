import { db } from './config/database';
import { decrypt } from './utils/crypto';
import axios from 'axios';
import crypto from 'crypto';

function generateSignature(accessId: string, accessSecret: string, method: string, path: string, query: string, body: string, timestamp: string, token: string = '') {
  const contentHash = crypto.createHash('sha256').update(body).digest('hex');
  const stringToSign = [ method, contentHash, '', path + (query ? '?' + query : '') ].join('\n');
  const str = accessId + token + timestamp + '' + stringToSign;
  return crypto.createHmac('sha256', accessSecret).update(str).digest('hex').toUpperCase();
}

async function run() {
  const account: any = db.prepare('SELECT * FROM TuyaAccount LIMIT 1').get();
  if (!account) {
    console.log('[DEBUG] No Tuya account found in the database. Actual linking failed because the account is not linked.');
    return;
  }
  console.log('[DEBUG] Found Tuya account linking credentials in DB:', account.accessId);
  const accessSecret = decrypt(account.accessSecret);
  
  const regionMap: Record<string, string> = { us: 'https://openapi.tuyaus.com', eu: 'https://openapi.tuyaeu.com', cn: 'https://openapi.tuyacn.com', in: 'https://openapi.tuyain.com' };
  const baseURL = (regionMap[account.region] || regionMap.us) as string;
  const client = axios.create({ baseURL });

  try {
    const t = Date.now().toString();
    const path = '/v1.0/token';
    const query = 'grant_type=1';
    const sign = generateSignature(account.accessId, accessSecret, 'GET', path, query, '', t);

    console.log(`[DEBUG] Attempting Tuya token GET request at ${baseURL}${path}?${query}...`);
    const resp = await client.get(`${path}?${query}`, {
      headers: { client_id: account.accessId, sign, t, sign_method: 'HMAC-SHA256' }
    });

    console.log('[DEBUG] Tuya Cloud Token Response:', resp.data);

    if (resp.data.success && resp.data.result) {
        const tokenStr = resp.data.result.access_token;
        const uid = account.uid || resp.data.result.uid;
        if (!uid) {
             console.log('[DEBUG] No UID provided during connection! This is required to get devices.');
             return;
        }

        console.log(`[DEBUG] Attempting Tuya devices GET request for UID: ${uid}`);
        const t2 = Date.now().toString();
        const path2 = `/v1.0/users/${uid}/devices`;
        const sign2 = generateSignature(account.accessId, accessSecret, 'GET', path2, '', '', t2, tokenStr);
        try {
            const resp2 = await client.get(path2, {
               headers: { client_id: account.accessId, sign: sign2, t: t2, sign_method: 'HMAC-SHA256', access_token: tokenStr }
            });
            console.log('[DEBUG] Tuya Cloud Devices Response (by UID):', resp2.data);
        } catch(e: any) {
            console.log('[DEBUG] Device fetch error HTTP response:', e.response?.data || e.message);
        }

        // Add a check by device ID to confirm project credentials work
        const targetDeviceId = 'd77166bf4031f78cd22yjp';
        console.log(`\n[DEBUG] Attempting to fetch specific Device ID: ${targetDeviceId}...`);
        const t3 = Date.now().toString();
        const path3 = `/v1.0/devices/${targetDeviceId}`;
        const sign3 = generateSignature(account.accessId, accessSecret, 'GET', path3, '', '', t3, tokenStr);
        try {
            const resp3 = await client.get(path3, {
               headers: { client_id: account.accessId, sign: sign3, t: t3, sign_method: 'HMAC-SHA256', access_token: tokenStr }
            });
            console.log('[DEBUG] Tuya Cloud Device Response (by Device ID):', resp3.data);
        } catch(e: any) {
             console.log('[DEBUG] Specific Device fetch error:', e.response?.data || e.message);
        }
    }
  } catch (error: any) {
    console.log('[DEBUG] Token fetch error HTTP response:', error.response?.data || error.message);
  }
}

run();
