const { TuyaService } = require('./src/services/tuya.service');
const { decrypt } = require('./src/utils/crypto');
const Database = require('better-sqlite3');
const db = new Database('database.sqlite');

const JWT_SECRET = 'super_secret_jwt_key_here';
process.env.JWT_SECRET = JWT_SECRET;

async function debugLink() {
  const account = db.prepare('SELECT * FROM TuyaAccount').get();
  if (!account) {
    console.log('No account found in DB');
    return;
  }

  const secret = decrypt(account.accessSecret);
  console.log('Access ID:', account.accessId);
  console.log('Region:', account.region);
  
  const tuya = new TuyaService({
    accessId: account.accessId,
    accessSecret: secret,
    region: account.region
  });

  try {
    console.log('Attempting getToken...');
    const token = await tuya.getToken();
    console.log('Token Success:', !!token);
  } catch (err) {
    console.log('Token Error:', err.message);
  }
}

debugLink();
