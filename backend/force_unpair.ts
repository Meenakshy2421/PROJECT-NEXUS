
import dotenv from 'dotenv';
dotenv.config();
import { TuyaService } from './src/services/tuya.service';
import { db } from './src/config/database';
import { decrypt } from './src/utils/crypto';

async function forceCloudUnpair() {
    const userId = '1f6b2574-7da3-4106-ad82-6952df1f0556'; // Meenakshy
    const account: any = db.prepare('SELECT * FROM TuyaAccount WHERE userId = ?').get(userId);
    
    if (!account) {
        console.log('No Tuya account found for user.');
        return;
    }

    const tuya = new TuyaService({
        accessId: account.accessId,
        accessSecret: decrypt(account.accessSecret),
        region: account.region
    });

    const devicesToUnpair = [
        'd739f313dec26e802eydu9', // Human motion sensors
        'd7e951f15a96e67202fadu'  // Terperature and Humdity
    ];

    for (const tuyaId of devicesToUnpair) {
        console.log(`Force unpairing ${tuyaId}...`);
        try {
            const result = await tuya.removeDevice(tuyaId);
            console.log(`Result for ${tuyaId}:`, result);
        } catch (e: any) {
            console.log(`Failed for ${tuyaId}:`, e.message);
        }
    }
}

forceCloudUnpair();
