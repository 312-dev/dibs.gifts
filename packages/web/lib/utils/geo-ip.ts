/**
 * Geo-IP lookup result
 */
export interface GeoIPResult {
  country?: string;
  city?: string;
}

// Note: This is a placeholder implementation.
// For production use, you should integrate MaxMind GeoLite2:
// 1. Sign up at https://dev.maxmind.com/geoip/geolite2-free-geolocation-data
// 2. Download GeoLite2-City.mmdb database
// 3. Install @maxmind/geoip2-node package
// 4. Implement the lookup using the local database file

/**
 * Looks up geographic location from an IP address.
 *
 * Currently returns empty results. To enable:
 * 1. Install @maxmind/geoip2-node
 * 2. Download and place GeoLite2-City.mmdb in the project
 * 3. Uncomment the implementation below
 *
 * @param ip - The IP address to look up
 * @returns Geographic location if available
 */
export async function getGeoFromIP(ip: string): Promise<GeoIPResult> {
  // Skip localhost and private IPs
  if (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    ip.startsWith('172.16.') ||
    ip.startsWith('172.17.') ||
    ip.startsWith('172.18.') ||
    ip.startsWith('172.19.') ||
    ip.startsWith('172.20.') ||
    ip.startsWith('172.21.') ||
    ip.startsWith('172.22.') ||
    ip.startsWith('172.23.') ||
    ip.startsWith('172.24.') ||
    ip.startsWith('172.25.') ||
    ip.startsWith('172.26.') ||
    ip.startsWith('172.27.') ||
    ip.startsWith('172.28.') ||
    ip.startsWith('172.29.') ||
    ip.startsWith('172.30.') ||
    ip.startsWith('172.31.')
  ) {
    return {};
  }

  // TODO: Implement MaxMind GeoLite2 lookup
  // Example implementation:
  //
  // import { Reader } from '@maxmind/geoip2-node';
  //
  // let reader: Reader | null = null;
  //
  // if (!reader) {
  //   reader = await Reader.open('./data/GeoLite2-City.mmdb');
  // }
  //
  // try {
  //   const response = reader.city(ip);
  //   return {
  //     country: response.country?.names?.en,
  //     city: response.city?.names?.en,
  //   };
  // } catch {
  //   return {};
  // }

  return {};
}

/**
 * Formats a location for display
 */
export function formatLocation(geo: GeoIPResult): string | undefined {
  if (!geo.country && !geo.city) {
    return undefined;
  }

  if (geo.city && geo.country) {
    return `${geo.city}, ${geo.country}`;
  }

  return geo.country || geo.city;
}
