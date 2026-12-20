import { OpenWrtAdapter } from '../openwrt/openwrt.adapter';

/**
 * Wavlink routers (4/6-antenna AC/AX series) run an OpenWrt-derived
 * firmware. Programmatic access uses the same ubus JSON-RPC transport;
 * on builds where /ubus is unavailable the device's web UI endpoints
 * differ per model — confirm against the actual unit.
 */
export class WavlinkAdapter extends OpenWrtAdapter {
  protected readonly vendorName = 'wavlink';
}
