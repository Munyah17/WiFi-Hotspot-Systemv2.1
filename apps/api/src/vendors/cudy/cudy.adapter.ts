import { OpenWrtAdapter } from '../openwrt/openwrt.adapter';

/**
 * Cudy routers (WR/TR/LT series) run an OpenWrt-derived firmware.
 * Same ubus JSON-RPC transport as stock OpenWrt; per-model endpoint
 * differences are handled through the shared transport.
 */
export class CudyAdapter extends OpenWrtAdapter {
  protected readonly vendorName = 'cudy';
}
