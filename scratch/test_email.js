const nodemailer = require('../backend/node_modules/nodemailer');
const Database = require('../backend/node_modules/better-sqlite3');
const path = require('path');

const db = new Database(path.resolve(__dirname, '../backend/database.sqlite'));

async function test() {
  const getSetting = (key) => {
    const row = db.prepare('SELECT value FROM SystemSettings WHERE key = ?').get(key);
    return row ? row.value : '';
  };

  const host = getSetting('SMTP_SERVER');
  const portStr = getSetting('SMTP_PORT') || '587';
  const user = getSetting('SMTP_USER');
  const pass = getSetting('SMTP_PASS');
  const fromEmail = getSetting('SMTP_FROM') || 'nexus@example.com';

  console.log('SMTP Config retrieved from DB:');
  console.log('Host:', host);
  console.log('Port:', portStr);
  console.log('User:', user);
  console.log('Pass:', pass ? '******' : '(empty)');
  console.log('From:', fromEmail);

  let transporter;

  if (host && user && pass) {
    console.log(`[SMTP] Connecting to: ${host}:${portStr}`);
    transporter = nodemailer.createTransport({
      host,
      port: parseInt(portStr),
      secure: portStr === '465',
      auth: { user, pass },
      tls: { rejectUnauthorized: false }
    });
  } else {
    console.log('No SMTP config, generating Ethereal on the fly...');
    const testAccount = await nodemailer.createTestAccount();
    console.log('Generated test user:', testAccount.user);
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
  }

  const mailOptions = {
    from: `"Nexus Smart System" <${fromEmail}>`,
    to: 'meenakshy2421@gmail.com',
    subject: 'Test Email from Nexus Scratch',
    text: 'Hello, this is a test email.',
  };

  try {
    console.log('Sending email...');
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('SMTP Error occurred:', error);
  } finally {
    db.close();
  }
}

test();
