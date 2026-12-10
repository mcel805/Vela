// @vitest-environment jsdom
// The status line's badge: the market session state normally, the replay mode while the
// chart replays past bars — and the ticker's dot spacing.
import { describe, it, expect } from 'vitest';
import { Statusline } from '../src/widget/statusline';
import type { CrosshairEvent } from '../src/core/ports/IChartRenderer';

// jsdom ships no CSS.escape; the kit's style injection needs it for its id lookup.
(globalThis as { CSS?: unknown }).CSS ??= { escape: (v: string) => v };

function make() {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const line = new Statusline(host, 'BINANCE:BTCUSDT');
    const badge = line.el.querySelector<HTMLElement>('.vela-sl-market')!;
    return { line, badge };
}

describe('Statusline badge', () => {
    it('shows the replay mode while replaying, then the market status again', () => {
        const { line, badge } = make();
        expect(badge.dataset.status).toBe('open');

        const bubble = badge.querySelector<HTMLElement>('.vela-callout')!;
        const replay = badge.querySelector<HTMLElement>('.vela-sl-replay-badge')!;
        expect([bubble.hidden, replay.hidden]).toEqual([false, true]);

        line.setReplaying(true);
        expect(badge.dataset.status).toBe('replay');
        expect([bubble.hidden, replay.hidden]).toEqual([true, false]);
        // circle and glyph in one drawing, in the inverse chip's colors (white on dark, dark on light)
        expect(replay.querySelector('circle')!.getAttribute('style')).toContain('var(--vela-selected-bg)');
        expect(replay.querySelector('path')!.getAttribute('style')).toContain('var(--vela-selected-fg)');

        line.setMarketStatus('closed'); // a session change while replaying waits for the end
        expect(badge.dataset.status).toBe('replay');

        line.setReplaying(false);
        expect(badge.dataset.status).toBe('closed');
        expect([bubble.hidden, replay.hidden]).toEqual([false, true]);
        line.destroy();
    });

    it('sits the meta dot one space after the ticker, not a full row gap away', () => {
        make().line.destroy();
        const css = [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
        expect(css).toContain('.vela-statusline .vela-sl-symbol + .vela-sl-meta { margin-left: calc(var(--vela-space-1) - var(--vela-space-2)); }');
    });
});

it('keeps the OHLC nodes stable as the cursor moves within a candle and refreshes revised prices', () => {
    const { line } = make();
    let move: ((event: CrosshairEvent) => void) | undefined;
    line.onChart({
        on: () => () => {},
        replay: { state: { active: false } },
        renderer: {
            onCrosshairMove: (callback: typeof move) => {
                move = callback;
                return () => {};
            },
        },
    } as unknown as Parameters<Statusline['onChart']>[0]);
    const readout = line.el.querySelector('.vela-sl-ohlc')!;
    const bar = { time: 1700000000000, open: 100, high: 102, low: 99, close: 101 };
    const hover = (ohlc: CrosshairEvent['ohlc'], price = 101) =>
        move!({
            time: ohlc?.time ?? null,
            paneKind: 'price',
            price,
            values: new Map(),
            ohlc,
        });
    hover(bar);
    const cell = readout.firstChild;
    expect(cell).not.toBeNull();
    hover({ ...bar }, 101.5);
    expect(readout.firstChild).toBe(cell);
    hover({ ...bar, close: 102 });
    expect(readout.textContent).toContain('C 102');
    hover(null);
    expect(readout.textContent).toBe('');
    line.destroy();
});
