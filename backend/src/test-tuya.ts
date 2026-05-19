import dotenv from 'dotenv';
import { TuyaService } from './services/tuya.service';

dotenv.config();

async function testTuyaConnection() {
  const accessId = process.env.TUYA_ACCESS_ID;
  const accessSecret = process.env.TUYA_ACCESS_SECRET;
  const region = (process.env.TUYA_REGION as any) || 'us';

  if (!accessId || !accessSecret) {
    console.error('Missing TUYA_ACCESS_ID or TUYA_ACCESS_SECRET in .env file');
    process.exit(1);
  }

  const tuya = new TuyaService({
    accessId,
    accessSecret,
    region,
  });

  try {
    console.log('Testing Tuya Connection...');
    const token = await tuya.getToken();
    console.log('✅ Token generated successfully!');
    console.log('Access Token:', token.access_token);
    console.log('UID:', token.uid);
    console.log('Expires In:', token.expire_time, 'seconds');
  } catch (error) {
    console.error('❌ Failed to connect to Tuya:', error instanceof Error ? error.message : error);
  }
}

testTuyaConnection();
