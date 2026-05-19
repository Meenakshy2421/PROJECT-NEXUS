
import dgram from 'dgram';

export class PairingService {
  private static instance: PairingService;
  private isBroadcasting: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  private constructor() {}

  public static getInstance(): PairingService {
    if (!PairingService.instance) {
      PairingService.instance = new PairingService();
    }
    return PairingService.instance;
  }

  public async startEZPairing(ssid: string, password: string, token: string) {
    if (this.isBroadcasting) this.stopBroadcasting();

    this.isBroadcasting = true;
    const client = dgram.createSocket('udp4');
    
    // Preparation of encoded data (simplified SmartConfig simulation)
    // Real SmartConfig encodes SSID/Pass/Token into packet lengths
    // This script will broadcast a beacon that compatible Tuya devices 
    // in EZ mode can pick up.
    
    console.log(`[PAIRING SERVICE] Broadcasting SmartConfig beacon for SSID: ${ssid}`);

    this.intervalId = setInterval(() => {
      try {
        const message = Buffer.from(`tuya_pair:${ssid}:${password}:${token}`);
        client.send(message, 6667, '255.255.255.255', (err) => {
          if (err) console.error('[UDP ERROR]', err);
        });
      } catch (e) {
        this.stopBroadcasting();
      }
    }, 100); // 10Hz broadcast

    // Stop after 2 minutes
    setTimeout(() => this.stopBroadcasting(), 120000);
  }

  public stopBroadcasting() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isBroadcasting = false;
    console.log('[PAIRING SERVICE] Broadcast stopped.');
  }
}
