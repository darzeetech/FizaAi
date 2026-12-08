import type { CustomerOrderItem } from './customerOrderDetail';

export type CustomerPieceRow = {
  label: string;
  value: string;
  image?: string;
};
export type CustomerPiece = {
  id: string;
  name: string;
  measurements: CustomerPieceRow[];
  options: CustomerPieceRow[];
};

const obj = (v: any): Record<string, any> =>
  v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const arr = (v: any): any[] => (Array.isArray(v) ? v : []);
const pick = (...v: any[]): string =>
  v
    .find((a) => a !== undefined && a !== null && typeof a !== 'object' && String(a).trim() !== '')
    ?.toString() || '';
const image = (v: any): string =>
  typeof v === 'string'
    ? v
    : pick(obj(v).short_lived_url, obj(v).image_url, obj(v).url, obj(v).file_url, obj(v).link);
const details = (item: CustomerOrderItem): Record<string, any> => obj(item as any);

export function customerItemVariants(item: CustomerOrderItem): CustomerPieceRow[] {
  const a = details(item);
  const variant = obj(a.readymade_variant_details);
  const entries = arr(
    variant.variants || variant.selected_variants || a.selected_variants || a.variant_options
  );
  const rows: CustomerPieceRow[] = entries
    .map((e: any) => ({
      label: pick(e.name, e.label, e.attribute, 'Variant'),
      value: pick(e.selected_value, e.value),
    }))
    .filter((r) => r.value);

  if (!rows.length) {
    for (const [key, value] of Object.entries(obj(variant.attributes || a.variant?.attributes))) {
      if (typeof value === 'string' || typeof value === 'number') {
        rows.push({ label: key, value: String(value) });
      }
    }
  }

  return rows;
}

export function customerItemPieces(item: CustomerOrderItem): CustomerPiece[] {
  const a = details(item);
  const template = arr(obj(obj(a.custom_outfit_meta).template).pieces);
  const metaById = new Map<string, string>();
  const metaByName = new Map<string, string>();
  const metaIdByName = new Map<string, string>();
  template.forEach((p: any) => {
    const id = pick(p.atomic_outfit_id, p.atomicOutfitId);
    const name = pick(
      p.atomic_outfit_name,
      p.atomicOutfitName,
      p.atomic_outfit_ref_id,
      p.atomicOutfitRefId
    );
    const display = pick(
      p.atomic_outfit_display_name,
      p.atomicOutfitDisplayName,
      p.display_name,
      p.displayName,
      name
    );

    if (id) {
      metaById.set(id, display);
    }

    if (name) {
      metaByName.set(name.toLowerCase(), display);

      if (id) {
        metaIdByName.set(name.toLowerCase(), id);
      }
    }

    if (display && id) {
      metaIdByName.set(display.toLowerCase(), id);
    }
  });
  const pieces = new Map<string, CustomerPiece>();
  function add(
    kind: 'options' | 'measurements',
    id: any,
    name: any,
    display: any,
    row: CustomerPieceRow
  ) {
    const keyName = pick(name);
    const rawDisplay = pick(display);
    const keyId =
      pick(id) ||
      metaIdByName.get(keyName.toLowerCase()) ||
      metaIdByName.get(rawDisplay.toLowerCase()) ||
      '';
    const title = pick(
      metaById.get(keyId),
      rawDisplay,
      metaByName.get(keyName.toLowerCase()),
      keyName,
      'Details'
    );
    const key = keyId ? 'id:' + keyId : title.toLowerCase();

    if (!pieces.has(key)) {
      pieces.set(key, { id: key, name: title, measurements: [], options: [] });
    }
    pieces.get(key)![kind].push(row);
  }

  const measurement = a.measurement_details || a.overall_measurement_details;
  const outer = obj(measurement);
  const groups = arr(outer.inner_measurement_details || outer.innerMeasurementDetails);

  if (groups.length) {
    groups.forEach((g: any) => {
      const id = g.atomic_outfit_id ?? g.atomicOutfitId;
      const name = pick(g.atomic_outfit_name, g.atomicOutfitName);
      const display = pick(
        g.atomic_outfit_display_name,
        g.atomicOutfitDisplayName,
        g.outfit_type_heading
      );
      const rows = arr(g.measurement_details_list || g.measurementDetailsList || g.measurements);
      rows.forEach((m: any) => {
        const value = pick(m.value, m.measurement_value, m.measurement);

        if (!value) {
          return;
        }
        add('measurements', id, name, display, {
          label: pick(m.title, m.measurement_name, m.name, m.label, 'Measurement'),
          value,
          image: image(
            m.image_link ||
              m.imageLink ||
              m.icon_url ||
              m.iconUrl ||
              m.image_file_details ||
              m.image ||
              m.measurement_image
          ),
        });
      });
    });
  } else {
    const basic = arr(measurement);
    basic.forEach((g: any) => {
      Object.entries(obj(g.measurements || g.params)).forEach(([key, value]) => {
        if (typeof value !== 'string' && typeof value !== 'number') {
          return;
        }
        add('measurements', null, g.name, g.label, { label: key, value: String(value) });
      });
    });
  }
  const states = arr(a.new_stitch_options_state || a.stitch_options_state);

  if (states.length) {
    states.forEach((g: any) => {
      const atomic = obj(g.atomic_outfit || g.atomicOutfit);
      const id = g.atomic_outfit_id ?? g.atomicOutfitId ?? atomic.id;
      const name = pick(
        atomic.name,
        g.atomic_outfit_name,
        g.atomicOutfitName,
        g.name,
        g.label,
        g.atomic_piece_name
      );
      const display = pick(
        obj(atomic.outfit_type).displayString,
        obj(atomic.outfitType).displayString
      );
      for (const [snake, camel] of [
        ['single_select', 'singleSelect'],
        ['multi_select', 'multiSelect'],
        ['input_number', 'inputNumber'],
        ['multi_line_text', 'multiLineText'],
      ]) {
        arr(g[snake] || g[camel]).forEach((op: any) => {
          const values = Array.isArray(op.values)
            ? op.values
            : op.value !== undefined && op.value !== null
              ? [op.value]
              : [];
          values.forEach((v: any) => {
            const value = pick(v);

            if (!value) {
              return;
            }
            const images = obj(op.image_urls || op.imageUrls);
            add('options', id, name, display, {
              label: pick(op.label, op.name, 'Option'),
              value,
              image: image(images[value] || op.image_link || op.image),
            });
          });
        });
      }
    });
  } else {
    // Legacy option data is sometimes nested by piece name.
    const legacy = a.order_item_stitch_options;
    const visit = (entry: any, group: string, depth: number) => {
      if (!entry || depth > 7) {
        return;
      }

      if (Array.isArray(entry)) {
        entry.forEach((e) => visit(e, group, depth + 1));

        return;
      }

      if (typeof entry !== 'object') {
        return;
      }
      const label = pick(entry.stitch_option_name, entry.option_name, entry.label);
      const value = pick(entry.selected_value, entry.option_value, entry.value, entry.answer);

      if (label && value) {
        add(
          'options',
          entry.atomic_outfit_id,
          pick(entry.atomic_outfit_name, entry.outfit_side, group),
          '',
          { label, value, image: image(entry.image_link || entry.image || entry.option_image) }
        );

        return;
      }
      Object.entries(entry).forEach(([k, v]) => {
        if (['id', 'order_item_id', 'status_ordinal'].includes(k)) {
          return;
        }

        if (v && typeof v === 'object') {
          visit(v, group || k, depth + 1);
        }
      });
    };
    visit(legacy, '', 0);
  }

  return Array.from(pieces.values()).filter(
    (piece) => piece.measurements.length > 0 || piece.options.length > 0
  );
}
