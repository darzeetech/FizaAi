export type ProductConfiguration = {
  variants: Record<string, string>;
  backendVariantId: string | number | null;
  sku: string;
};

export type ServiceMeasurementConfiguration = {
  choices: Record<string, 'now' | 'later' | string>;
  values: Record<string, string | number | Record<string, string | number>>;
};

export type ServiceConfiguration = {
  measurements: ServiceMeasurementConfiguration;
  options: Record<string, unknown>;
  requestedDate?: string;
  notes?: string;
};

export type CommerceConfiguration = ProductConfiguration | ServiceConfiguration;
