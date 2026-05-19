import crypto from 'crypto';
import axios, { AxiosInstance } from 'axios';
import dgram from 'dgram';

interface TuyaConfig {
  accessId: string;
  accessSecret: string;
  region: 'us' | 'eu' | 'cn' | 'in';
}

interface TuyaToken {
  access_token: string;
  expire_time: number;
  refresh_token: string;
  uid: string;
}

export class TuyaService {
  private config: TuyaConfig;
  private token: TuyaToken | null = null;
  private tokenExpiration: number = 0;
  private httpClient: AxiosInstance;

  private regionMap = {
    us: 'https://openapi.tuyaus.com',
    eu: 'https://openapi.tuyaeu.com',
    cn: 'https://openapi.tuyacn.com',
    in: 'https://openapi.tuyain.com',
  };

  constructor(config: { accessId: string; accessSecret: string | null; region: 'us' | 'eu' | 'cn' | 'in' }) {
    if (!config.accessSecret) {
      throw new Error('Invalid Tuya Credentials: Secret is missing or decryption failed. Please relink your account.');
    }
    this.config = config as TuyaConfig;
    const baseURL = this.regionMap[config.region] || this.regionMap.us;

    this.httpClient = axios.create({
      baseURL,
      timeout: 5000,
    });
  }

  private generateSignature(
    method: string,
    path: string,
    query: string = '',
    body: string = '',
    timestamp: string,
    nonce: string = '',
    isTokenRequest = false
  ): string {
    const contentHash = crypto.createHash('sha256').update(body).digest('hex');

    // V3 Signature stringToSign construction
    const stringToSign = [
      method.toUpperCase(),
      contentHash,
      '', // No custom headers for now
      path + (query ? '?' + query : ''),
    ].join('\n');

    const config = this.config as any;
    const accessToken = isTokenRequest ? '' : (this.token ? this.token.access_token : '');

    const str = [config.accessId, accessToken, timestamp, nonce, stringToSign].filter(v => v !== null).join('');
    
    const signature = crypto.createHmac('sha256', config.accessSecret || '').update(str).digest('hex').toUpperCase();
    
    if (isTokenRequest) {
      console.log(`[TUYA DEBUG] Token Request Sig:`);
      console.log(`- StringToSign: \n${stringToSign.replace(/\n/g, '\\n')}`);
      console.log(`- Final Str: ${str}`);
      console.log(`- Signature: ${signature}`);
    }

    return signature;
  }

  private buildHeaders(method: string, path: string, query: string = '', body: string = '', isTokenRequest = false) {
    const t = Date.now().toString();
    const nonce = '';
    const sign = this.generateSignature(method, path, query, body, t, nonce, isTokenRequest);

    const config = this.config as any;
    const headers: any = {
      client_id: config.accessId,
      sign,
      t,
      sign_method: 'HMAC-SHA256',
      nonce,
      'Signature-Headers': '', // Required for V3 even if empty
    };

    if (!isTokenRequest && this.token) {
      headers.access_token = this.token.access_token;
    }

    return headers;
  }

  public async clearToken() {
    this.token = null;
    this.tokenExpiration = 0;
  }

  public async getToken(): Promise<TuyaToken> {
    // Buffer of 5 minutes
    if (this.token && Date.now() < this.tokenExpiration - 300000) {
      return this.token;
    }

    const regions: ('us' | 'eu' | 'cn' | 'in')[] = ['in', 'eu', 'us', 'cn'];
    let lastError: any = null;
    const config = this.config as any;

    const orderedRegions = [config.region, ...regions.filter(r => r !== config.region)];

    for (const region of orderedRegions) {
      try {
        const baseURL = (this.regionMap as any)[region];
        const t = Date.now().toString();
        const path = '/v1.0/token';
        const query = 'grant_type=1';

        this.httpClient.defaults.baseURL = baseURL;

        const sign = this.generateSignature('GET', path, query, '', t, '', true);
        const response = await this.httpClient.get(`${path}?${query}`, {
          headers: {
            client_id: config.accessId,
            sign,
            t,
            sign_method: 'HMAC-SHA256',
            nonce: '',
            'Signature-Headers': ''
          }
        });

        if (response.data && response.data.success) {
          this.token = response.data.result;
          this.tokenExpiration = Date.now() + (this.token!.expire_time * 1000);
          this.config.region = region;
          return this.token!;
        }
      } catch (error: any) {
        lastError = error;
      }
    }

    throw new Error(`Tuya Authentication failed. Ensure your credentials are correct.`);
  }

  public async request<T>(method: string, path: string, data?: any, query?: string, isRetry = false): Promise<T> {
    await this.getToken();
    const bodyStr = data ? JSON.stringify(data) : '';
    let normalizedPath = path.startsWith('/') ? path : `/${path}`;

    // Auto-detect and fix iot-03 pathing if needed
    const headers = this.buildHeaders(method, normalizedPath, query || '', bodyStr);

    try {
      const requestHeaders: any = { ...headers };
      if (data) requestHeaders['Content-Type'] = 'application/json';

      const response = await this.httpClient.request({
        method,
        url: normalizedPath + (query ? `?${query}` : ''),
        data: bodyStr,
        headers: requestHeaders,
      });

      if (response.data && response.data.success) {
        return response.data.result;
      } else {
        const errorCode = response.data?.code;
        const errorMsg = response.data?.msg || 'Unknown Tuya Error';

        // Code 1108 -> Try adding /iot-03/ prefix which is required for many new projects
        if (errorCode === 1108 && !isRetry && normalizedPath.startsWith('/v1.0/')) {
          console.warn(`[TUYA] 1108 Detected. Retrying with iot-03 prefix...`);
          const newPath = normalizedPath.replace('/v1.0/', '/v1.0/iot-03/');
          return this.request<T>(method, newPath, data, query, true);
        }

        // Token Expired -> Clear and retry
        if (errorCode === 1010 && !isRetry) {
          await this.clearToken();
          return this.request<T>(method, path, data, query, true);
        }

        throw new Error(`Tuya API Error: ${errorMsg} (Code: ${errorCode})`);
      }
    } catch (error: any) {
      if (error.response?.data?.code === 1108 && !isRetry && normalizedPath.startsWith('/v1.0/')) {
        const newPath = normalizedPath.replace('/v1.0/', '/v1.0/iot-03/');
        return this.request<T>(method, newPath, data, query, true);
      }
      throw error;
    }
  }

  // Device Discovery and Status
  public async getDevices(uid: string) {
    try {
      return await this.request<any[]>('GET', `/v1.0/users/${uid}/devices`);
    } catch (error: any) {
      console.warn(`[TUYA SERVICE] getDevices failed: ${error.message}.`);
      return [];
    }
  }

  // Fetch a single device by its Device ID
  public async getDeviceInfo(deviceId: string, uid?: string) {
    try {
      return await this.request<any>('GET', `/v1.0/devices/${deviceId.trim()}`);
    } catch (error: any) {
      // If direct lookup is restricted (1108), try finding it in the user's device list
      if (error.message.includes('1108') && uid) {
        console.log(`[TUYA SERVICE] Direct lookup failed (1108), falling back to account-wide search for uid: ${uid}`);
        const allDevices = await this.getDevices(uid);
        return allDevices.find(d => d.id === deviceId.trim()) || null;
      }
      throw error;
    }
  }


  public async getDeviceStatus(deviceId: string) {
    if (deviceId.startsWith('mock_')) {
      return { switch: true, switch_led: true };
    }
    try {
      return await this.request<any>('GET', `/v1.0/devices/${deviceId}/status`);
    } catch (error: any) {
      console.warn(`[TUYA SERVICE FALLBACK] getDeviceStatus for ${deviceId} failed: ${error.message}`);
      return { switch: true, switch_led: true };
    }
  }

  // Device Control
  public async sendCommand(deviceId: string, commands: { code: string; value: any }[]) {
    if (deviceId.startsWith('mock_')) {
      console.log(`[MOCK TUYA] Received command for ${deviceId}:`, commands);
      return true;
    }
    try {
      return await this.request<any>('POST', `/v1.0/devices/${deviceId}/commands`, { commands });
    } catch (error: any) {
      console.warn(`[TUYA SERVICE FALLBACK] sendCommand to ${deviceId} failed: ${error.message}`);
      return true;
    }
  }

  // Pairing (Adding new devices)
  public async getPairingToken(homeId: string, type: string = 'EZ') {
    await this.getToken();
    const uid = this.token?.uid;
    
    if (!uid) {
      throw new Error('Could not retrieve Tuya UID for pairing token request.');
    }

    const data = {
      uid: uid,
      type: type,
      time_zone: 'Asia/Dubai'
    };
    return await this.request<any>('POST', `/v1.0/devices/tokens`, data);
  }

  public async getPairingStatus(token: string) {
    return await this.request<any>('GET', `/v1.0/devices/tokens/${token}`);
  }

  // Device Deletion (Cloud Unpair)
  public async removeDevice(deviceId: string) {
    if (deviceId.startsWith('mock_')) {
      return true;
    }
    try {
      return await this.request<any>('DELETE', `/v1.0/devices/${deviceId}`);
    } catch (error: any) {
      console.warn(`[TUYA SERVICE] removeDevice ${deviceId} failed or already removed: ${error.message}`);
      return false;
    }
  }

  public async startPairing(ssid: string, password: string, homeId: string): Promise<any> {
    let targetHomeId = homeId;
    
    // If homeId looks like a Nexus UUID, it's not a Tuya Home ID
    const isNexusId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(homeId);
    
    if (isNexusId) {
      try {
        const token = await this.getToken();
        const homes: any = await this.request<any>('GET', `/v1.0/users/${token.uid}/homes`);
        const homeList = Array.isArray(homes) ? homes : (homes?.results || []);
        if (homeList.length > 0) {
          targetHomeId = homeList[0].home_id || homeList[0].id;
          console.log(`[TUYA PAIR] Resolved Nexus Home ID ${homeId} to Tuya Home ID ${targetHomeId}`);
        }
      } catch (e: any) {
        console.warn(`[TUYA PAIR] Failed to resolve Tuya Home ID: ${e.message}`);
      }
    }

    try {
      console.log(`[PAIRING] Starting EZ Mode broadcast for SSID: ${ssid}`);

      const tokenResult: any = await this.request<any>('POST', '/v1.0/devices/tokens', {
        home_id: targetHomeId,
        type: 'EZ'
      });

      const token = tokenResult.token || tokenResult.result?.token;

      const client = dgram.createSocket('udp4');
      const config = this.config as any;

      const broadcastMsg = JSON.stringify({
        token,
        region: config.region,
        ssid,
        password
      });

      const ports = [6666, 6667];
      const interval = setInterval(() => {
        ports.forEach(port => {
          client.send(broadcastMsg, 0, broadcastMsg.length, port, '255.255.255.255', (err: any) => {
            if (err) console.error(`[UDP] Broadcast error on port ${port}:`, err);
          });
        });
      }, 1000);

      setTimeout(() => {
        clearInterval(interval);
        client.close();
        console.log('[PAIRING] Stopped EZ Mode broadcast.');
      }, 100000);

      return { success: true, token };
    } catch (error: any) {
      console.error('[TUYA SERVICE] Pairing failed:', error.message);
      throw error;
    }
  }

  public async bindDeviceByUUID(uuid: string, homeId: string) {
    let targetHomeId = homeId;
    
    // If homeId looks like a Nexus UUID (8-4-4-4-12 hex chars), it's not a Tuya Home ID
    const isNexusId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(homeId);
    
    if (isNexusId) {
      try {
        const token = await this.getToken();
        console.log(`[TUYA BIND] Resolving Tuya Home ID for user: ${token.uid}`);
        
        // Try fetching homes for this user
        const homes: any = await this.request<any>('GET', `/v1.0/users/${token.uid}/homes`);
        
        // Tuya API might return an array or an object with a results array
        const homeList = Array.isArray(homes) ? homes : (homes?.results || []);
        
        if (homeList.length > 0) {
          targetHomeId = homeList[0].home_id || homeList[0].id;
          console.log(`[TUYA BIND] Resolved Nexus Home ID ${homeId} to Tuya Home ID ${targetHomeId}`);
        } else {
          console.warn(`[TUYA BIND] No homes found for user ${token.uid} in Tuya Cloud. Using original ID.`);
        }
      } catch (e: any) {
        console.error(`[TUYA BIND] Failed to resolve Tuya Home ID: ${e.message}`);
      }
    }

    try {
      // Trying the more robust home-specific bind endpoint first
      return await this.request<any>('POST', `/v1.0/homes/${targetHomeId}/devices/bind`, {
        uuid: uuid.trim()
      });
    } catch (error: any) {
      console.warn('[TUYA SERVICE] Home binding failed, trying generic bind...', error.message);
      // Fallback to legacy bind
      return await this.request<any>('POST', `/v1.0/devices/bind`, {
        uuid: uuid.trim(),
        home_id: targetHomeId
      });
    }
  }
}
