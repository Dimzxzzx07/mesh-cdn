export const MeshCDNConfigSchema = {
  validate: (config: any) => {
    const errors: string[] = [];
    if (!config.signalingUrl) errors.push("signalingUrl is required");
    if (config.maxPeers && (config.maxPeers < 1 || config.maxPeers > 50)) {
      errors.push("maxPeers must be between 1 and 50");
    }
    if (config.chunkSize && (config.chunkSize < 1024 || config.chunkSize > 65536)) {
      errors.push("chunkSize must be between 1024 and 65536");
    }
    return { valid: errors.length === 0, errors };
  }
};

export function validateConfig(schema: any, config: unknown): any {
  return MeshCDNConfigSchema.validate(config);
}

export function partialValidate(schema: any, config: unknown): any {
  return MeshCDNConfigSchema.validate(config);
}

export interface ValidationResult {
  valid: boolean;
  errors?: string[];
}
