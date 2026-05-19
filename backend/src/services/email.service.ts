import nodemailer from 'nodemailer';
import { db } from '../config/database';

interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export const sendEmail = async (options: SendMailOptions) => {
  try {
    // 1. Fetch SMTP settings from SystemSettings database table
    const getSetting = (key: string): string => {
      const row: any = db.prepare('SELECT value FROM SystemSettings WHERE key = ?').get(key);
      return row ? row.value : '';
    };

    const host = getSetting('SMTP_SERVER');
    const portStr = getSetting('SMTP_PORT') || '587';
    const user = getSetting('SMTP_USER');
    const pass = getSetting('SMTP_PASS');
    const fromEmail = getSetting('SMTP_FROM') || 'nexus@example.com';

    let transporter: nodemailer.Transporter;

    if (host && user && pass) {
      // Real SMTP Server Configured
      console.log(`[SMTP] Utilizing configured SMTP server: ${host}:${portStr}`);
      transporter = nodemailer.createTransport({
        host,
        port: parseInt(portStr),
        secure: portStr === '465', // true for 465, false for others
        auth: {
          user,
          pass,
        },
        tls: {
          rejectUnauthorized: false
        }
      });
    } else {
      console.error('[SMTP] No server configured. Please configure SMTP Outbound settings in the Super Admin Dashboard.');
      return { success: false, message: 'SMTP not configured' };
    }

    const mailOptions = {
      from: `"Nexus Smart System" <${fromEmail}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html || options.text.replace(/\n/g, '<br>'),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[SMTP] Email successfully sent! Message ID: ${info.messageId}`);

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[SMTP] Critical Error sending email:', error);
    throw error;
  }
};
