import {describe, expect, it} from 'vitest';
import {createSlotScale} from '../../packages/core/src/plugins/time-grid/lib.js';

const HOUR = 3600;

// Half-hour slots with a label per hour, 28px high with events and 12px without
function scale(chunks) {
    return createSlotScale(chunks, 24, HOUR / 2, 2, 28, 12);
}

describe('createSlotScale', () => {
    it('keeps all slots equal without the empty height', () => {
        let {heights, toPixels, toSeconds} = createSlotScale([{top: 9 * HOUR, height: HOUR}], 24, HOUR / 2, 2, 28);
        expect(new Set(heights)).toEqual(new Set([28]));
        expect(toPixels(10 * HOUR)).toBe(560);
        expect(toSeconds(560)).toBe(10 * HOUR);
    });

    it('lowers only the hours without events', () => {
        let {heights, toPixels} = scale([
            {top: 9 * HOUR, height: HOUR},  // ends at 10:00, so it does not take 10:00
            {top: 13.75 * HOUR, height: HOUR / 2},  // takes 13:00 and 14:00
            {top: 17 * HOUR, height: 0}
        ]);
        expect(heights.flatMap((height, i) => height === 28 ? [i] : [])).toEqual([9, 13, 14, 17]);
        expect(toPixels(9 * HOUR)).toBe(216);
        expect(toPixels(9.5 * HOUR)).toBe(244);
        expect(toPixels(10 * HOUR)).toBe(272);
        expect(toPixels(24 * HOUR)).toBe(20 * 24 + 4 * 56);
    });

    it('converts pixels back to the same time', () => {
        let {toPixels, toSeconds} = scale([{top: 9 * HOUR, height: 2 * HOUR}]);
        for (let time = 0; time < 24 * HOUR; time += HOUR / 2) {
            expect(toSeconds(toPixels(time))).toBe(time);
            expect(Math.floor(toSeconds(toPixels(time) + 11) / (HOUR / 2)) * HOUR / 2).toBe(time);
        }
        expect(toSeconds(-6)).toBeLessThan(0);
    });

    it('ignores the part of an event outside the grid', () => {
        expect(scale([{top: 23 * HOUR, height: 5 * HOUR}]).heights).toHaveLength(24);
    });
});
