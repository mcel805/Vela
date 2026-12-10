import { describe, it, expect } from 'vitest';
import { ChromeRenderer } from '../src/renderers/native/chrome/ChromeRenderer';
import { SceneGraph } from '../src/renderers/native/core/SceneGraph';
import { modelDrawingSet } from '../src/renderers/shared/DrawingSceneRenderer';
import { computePaneScale } from '../src/renderers/native/core/autoscale';
import type { IndicatorModel } from '../src/core/model/indicator';

function liquidity(overlay = false): IndicatorModel {
    return {
        id: 'liquidity',
        title: 'Liquidity',
        overlay: true,
        paneHint: 'price',
        paneId: 'price',
        drawingAutoscale: false,
        series: [],
        fills: [],
        backgrounds: [],
        priceLines: [],
        inputs: [],
        inputValues: {},
        lines: [58000, 88000].map((price, i) => ({
            id: `level-${i}`,
            paneId: 'price',
            xloc: 'bar_index',
            extend: 'both',
            x1: 0,
            x2: 1,
            y1: price,
            y2: price,
            color: '#fff',
            width: 1,
            style: 'solid',
            invisible: false,
            arrowLeft: false,
            arrowRight: false,
            overlay,
        })),
    };
}

describe('indicator drawing autoscale opt-out', () => {
    const vr = { from: 0, to: 2 };
    it.each([false, true])('keeps drawing geometry but excludes prices (force overlay: %s)', (overlay) => {
        const model = liquidity(overlay),
            chrome = new ChromeRenderer(),
            scene = new SceneGraph();
        scene.indicators.set(model.id, model);
        expect(modelDrawingSet(model, overlay).lines).toEqual(model.lines);
        expect(chrome.paneDrawingsRange([model], scene, true, vr)).toBeNull();
        model.drawingAutoscale = true;
        expect(chrome.paneDrawingsRange([model], scene, true, vr)).toEqual({ min: 58000, max: 88000 });
        delete model.drawingAutoscale;
        expect(chrome.paneDrawingsRange([model], scene, true, vr)).toEqual({ min: 58000, max: 88000 });
    });
    it('fits BTC candles while retaining distant daily liquidity lines', () => {
        const model = liquidity(),
            chrome = new ChromeRenderer(),
            scene = new SceneGraph();
        const bars = Array.from({ length: 3 }, (_, i) => ({ time: i * 60000, open: 82760 + i, high: 82781 + i, low: 82750 + i, close: 82763 + i, volume: 1 }));
        scene.indicators.set(model.id, model);
        const dr = chrome.paneDrawingsRange([model], scene, true, vr);
        const scale = computePaneScale([model], bars, true, 0, 2, dr);
        expect(scale.max - scale.min).toBeLessThan(100);
        expect(scale.min).toBeLessThanOrEqual(82750);
        expect(scale.max).toBeGreaterThanOrEqual(82783);
        expect(model.lines).toHaveLength(2);
    });
});
