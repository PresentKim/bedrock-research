import { COLOR, CLEAN, rect, thumb, slotWrap, slotText, view, slotButton, topLeft } from "../lib.mjs";

export function bar(prefix, width, y) {
  return [
    { [`${prefix}_outline`]: rect(COLOR.outline, [width, 6], [0, y + 6], { layer: 1 }) },
    { [`${prefix}_groove`]: rect(COLOR.grayHalf, [width - 2, 4], [1, y + 7], { layer: 2 }) },
  ];
}

export const sliderIs = (slider, k) => view(`(#slider_value = ${k})`, "#visible", slider);

export function sliderLabel(name, slider, k, text, offset, { scale = 0.6, color = COLOR.text } = {}) {
  return {
    [name]: {
      type: "label", localize: false, text, color, ...topLeft, offset, font_scale_factor: scale, layer: 3,
      bindings: [sliderIs(slider, k)],
    },
  };
}

export function tapBar(ctx, prefix, { steps, cell, keys, valueSlot, tapSlot, y }) {
  const track = steps * cell;
  const at = (k) => [slotText, view(`(${CLEAN} = '${keys[k]}')`, "#visible")];
  return [
    ...bar(prefix, track, y),
    ...Array.from({ length: steps }, (_, k) => slotWrap(`${prefix}_fill${k}`, [Math.max(6, k * cell + cell / 2), 4], [1, y + 7], {
      fill: rect(COLOR.green, [Math.max(6, k * cell + cell / 2 - 1), 4], [0, 0], { collection_index: ctx.slot(valueSlot), layer: 1, bindings: at(k) }),
    }, 2)),
    ...Array.from({ length: steps }, (_, k) => slotWrap(`${prefix}_thumb${k}`, [11, 16], [k * cell + cell / 2 - 5, y + 1], {
      thumb: { ...thumb([11, 16], [0, 0]), collection_index: ctx.slot(valueSlot), bindings: at(k) },
    }, 3)),
    ...Array.from({ length: steps }, (_, k) => slotButton(`${prefix}_tap${k}`, ctx.slot(tapSlot + k), [k * cell, y], [cell, 17])),
  ];
}
