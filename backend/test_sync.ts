
import dotenv from 'dotenv';
dotenv.config();
import { TuyaService } from './src/services/tuya.service';
import { db } from './src/config/database';
import { decrypt } from './src/utils/crypto';

async function testSync() {
    const userId = '1f6b2574-7da3-4106-ad82-6952df1f0556';
    const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);
    
    if (!account) return;

    const tuya = new TuyaService({
        accessId: account.accessId,
        accessSecret: decrypt(account.accessSecret),
        region: account.region
    });

    try {
        console.log('Testing global device fetch...');
        const result = await tuya.getDevices(account.uid);
        console.log('Sync Result:', JSON.stringify(result).substring(0, 200));
    } catch (e: any) {
        console.log('Sync Failed:', e.message);
    }
}

testSync();
