import type { InputSchema } from '../../model/inputs';
import { NEUTRAL } from '../../palette';
import type { ClassicIndicatorSpec } from './define';
import { num, str } from './define';
import { colorInput, intInput } from './shared';
import { ema, map, sma, sourceValues, sub, zip } from './math';

const WT_GREEN = '#00c853';
const WT_ORANGE = '#ff6d00';
const WT_BLUE = '#2196f3';

/** LazyBear-style WaveTrend oscillator, calculated from the chart's own bars. */
const waveTrendSpec: ClassicIndicatorSpec = {
    type: 'wave-trend',
    title: 'Wave Trend',
    shortTitle: 'WT',
    overlay: false,
    inputs: [
        intInput('channelLength', 'Channel Length', 10, 1, 5000, 'EMA length for the HLC3 channel mean and mean deviation.'),
        intInput('averageLength', 'Avg length', 21, 1, 5000, 'EMA length applied to the normalized channel deviation.'),
        intInput('overbought1', 'Overbought 1', 60, -500, 500, 'Outer overbought reference level.'),
        intInput('overbought2', 'Overbought 2', 53, -500, 500, 'Inner overbought reference level.'),
        intInput('oversold1', 'Oversold 1', -60, -500, 500, 'Outer oversold reference level.'),
        intInput('oversold2', 'Oversold 2', -53, -500, 500, 'Inner oversold reference level.'),
        colorInput(WT_GREEN, 'Wave trend 1', 'wt1Color', 'Color of the main WaveTrend line.'),
        colorInput(WT_ORANGE, 'Wave trend 2', 'wt2Color', 'Color of the 4-bar signal average.'),
        colorInput(WT_BLUE, 'Wave difference', 'differenceColor', 'Color of the WT1 minus WT2 histogram.'),
        colorInput(NEUTRAL, 'Zero', 'zeroColor', 'Color of the zero reference line.'),
        colorInput(WT_ORANGE, 'Overbought', 'overboughtColor', 'Color of the overbought reference levels.'),
        colorInput(WT_GREEN, 'Oversold', 'oversoldColor', 'Color of the oversold reference levels.'),
    ],
    compute: (bars, inputs) => {
        const channelLength = Math.max(1, Math.floor(num(inputs, 'channelLength', 10)));
        const averageLength = Math.max(1, Math.floor(num(inputs, 'averageLength', 21)));
        const ap = sourceValues(bars, 'HLC3');
        const esa = ema(ap, channelLength);
        const deviation = ema(map(sub(ap, esa), Math.abs), channelLength);
        const ci = zip(sub(ap, esa), deviation, (delta, meanDeviation) =>
            meanDeviation > 0 ? delta / (0.015 * meanDeviation) : Number.NaN,
        );
        const wt1 = ema(ci, averageLength);
        const wt2 = sma(wt1, 4);
        const difference = sub(wt1, wt2);
        const overbought1 = num(inputs, 'overbought1', 60);
        const overbought2 = num(inputs, 'overbought2', 53);
        const oversold1 = num(inputs, 'oversold1', -60);
        const oversold2 = num(inputs, 'oversold2', -53);

        return {
            plots: [
                { key: 'wt1', title: 'Wave trend 1', values: wt1, color: str(inputs, 'wt1Color', WT_GREEN), width: 1 },
                { key: 'wt2', title: 'Wave trend 2', values: wt2, color: str(inputs, 'wt2Color', WT_ORANGE), width: 1, lineStyle: 'dotted' },
                { key: 'difference', title: 'Wave difference', kind: 'histogram', values: difference, color: str(inputs, 'differenceColor', WT_BLUE), base: 0 },
            ],
            levels: [
                { key: 'zero', price: 0, color: str(inputs, 'zeroColor', NEUTRAL), lineStyle: 'solid', title: 'Zero' },
                { key: 'overbought1', price: overbought1, color: str(inputs, 'overboughtColor', WT_ORANGE), lineStyle: 'solid', title: 'Overbought 1' },
                { key: 'overbought2', price: overbought2, color: str(inputs, 'overboughtColor', WT_ORANGE), lineStyle: 'dashed', title: 'Overbought 2' },
                { key: 'oversold1', price: oversold1, color: str(inputs, 'oversoldColor', WT_GREEN), lineStyle: 'solid', title: 'Oversold 1' },
                { key: 'oversold2', price: oversold2, color: str(inputs, 'oversoldColor', WT_GREEN), lineStyle: 'dashed', title: 'Oversold 2' },
            ],
        };
    },
};

export const waveTrendSpecs: ClassicIndicatorSpec[] = [waveTrendSpec];
