import crypto from 'crypto';

const ENCRYPTION_KEY = crypto.createHash('sha256').update(String(process.env.JWT_SECRET || 'secret')).digest('base64').substring(0, 32); 
const IV_LENGTH = 16;

export function encrypt(text: string) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  const authTag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted.toString('hex');
}

export function decrypt(text: string) {
  try {
    const textParts = text.split(':');
    if (textParts.length < 3) return text; // Not encrypted
    const iv = Buffer.from(textParts[0] as string, 'hex');
    const authTag = Buffer.from(textParts[1] as string, 'hex');
    const encryptedText = Buffer.from(textParts[2] as string, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY), iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (error) {
    console.warn('[CRYPTO] Decryption failed, returning original/null');
    return null; // Return null to indicate decryption failed
  }
}
