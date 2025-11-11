import { type IBookingProvider } from "./base-provider";
import { DirectProvider } from "./direct-provider";
import { GolfNowProvider } from "./golfnow-provider";

/**
 * Provider Registry
 * Maps provider names to their implementations
 */
export const providerRegistry: Record<string, () => IBookingProvider> = {
  'Direct': () => new DirectProvider(),
  'GolfNow': () => new GolfNowProvider(),
  'TeeOff': () => new GolfNowProvider(), // TeeOff uses same API as GolfNow
};

/**
 * Get a provider instance by name
 * @param providerName - Name of the provider (e.g., "GolfNow", "Direct")
 * @returns Provider instance
 */
export function getProvider(providerName: string): IBookingProvider {
  const providerFactory = providerRegistry[providerName];
  
  if (!providerFactory) {
    throw new Error(`Unknown booking provider: ${providerName}`);
  }
  
  return providerFactory();
}

/**
 * Get all available provider names
 */
export function getAvailableProviders(): string[] {
  return Object.keys(providerRegistry);
}

// Export types and classes for use in other modules
export * from "./base-provider";
export { DirectProvider } from "./direct-provider";
export { GolfNowProvider } from "./golfnow-provider";
