export type PieceConfig = {
  measurements: any[];
  optionGroups: any[];
};

export function normalizePieceConfig(measurementPayload: any, optionsPayload: any): PieceConfig {
  const measurementsPayload = measurementPayload?.data ?? measurementPayload;
  const optionsData = optionsPayload?.data ?? optionsPayload;
  const measurementSource =
    measurementsPayload?.params ||
    measurementsPayload?.measurement_params ||
    measurementsPayload?.measurementParams ||
    measurementsPayload?.response?.params ||
    measurementsPayload?.data?.params ||
    [];

  const optionSource =
    optionsData?.response ||
    optionsData?.stitch_options ||
    optionsData?.stitchOptions ||
    optionsData?.data ||
    [];

  const rawScale = String(
    measurementsPayload?.measurementScale ||
      measurementsPayload?.measurement_scale ||
      ''
  ).toLowerCase();
  const defaultUnit = rawScale.includes('cm') || rawScale.includes('centimeter')
    ? 'cm'
    : 'in';

  const measurements = (Array.isArray(measurementSource) ? measurementSource : [])
    .filter((entry: any) => entry?.name)
    .map((entry: any) => ({
      ...entry,
      iconUrl: entry?.iconUrl || entry?.icon_url || '',
      imageUrl: entry?.imageUrl || entry?.image_url || entry?.icon_url || '',
      sortIndex: entry?.sortIndex ?? entry?.sort_index ?? null,
      unit: entry?.unit || defaultUnit,
    }))
    .sort(
      (a: any, b: any) =>
        Number(a?.sortIndex ?? 9999) -
        Number(b?.sortIndex ?? 9999)
    );

  const optionGroups = (Array.isArray(optionSource) ? optionSource : [])
    .filter((group: any) => group?.is_valid !== false && (group?.key || group?.name))
    .sort(
      (a: any, b: any) =>
        Number(a?.sort_index ?? a?.sortIndex ?? 9999) -
        Number(b?.sort_index ?? b?.sortIndex ?? 9999)
    );

  return { measurements, optionGroups };
}
