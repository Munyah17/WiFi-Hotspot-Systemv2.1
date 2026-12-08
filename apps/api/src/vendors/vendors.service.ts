import { Injectable, BadRequestException } from '@nestjs/common';
import { DeviceAdapter } from './device-adapter.interface';
import { MikroTikAdapter } from './mikrotik/mikrotik.adapter';
import { RuijieAdapter } from './ruijie/ruijie.adapter';
import { TpLinkAdapter } from './tplink/tplink.adapter';

@Injectable()
export class VendorsService {
  private adapters: Map<string, DeviceAdapter> = new Map();

  constructor(
    private mikrotikAdapter: MikroTikAdapter,
    private ruijieAdapter: RuijieAdapter,
    private tplinkAdapter: TpLinkAdapter,
  ) {
    this.adapters.set('mikrotik', this.mikrotikAdapter);
    this.adapters.set('ruijie', this.ruijieAdapter);
    this.adapters.set('tplink', this.tplinkAdapter);
  }

  getAdapter(vendor: string): DeviceAdapter {
    const adapter = this.adapters.get(vendor.toLowerCase());
    if (!adapter) {
      throw new BadRequestException(`Unsupported vendor: ${vendor}`);
    }
    return adapter;
  }

  async connectDevice(vendor: string, credentials: any) {
    const adapter = this.getAdapter(vendor);
    await adapter.connect(credentials);
    return { success: true };
  }

  async disconnectDevice(vendor: string) {
    const adapter = this.getAdapter(vendor);
    await adapter.disconnect();
    return { success: true };
  }
}
