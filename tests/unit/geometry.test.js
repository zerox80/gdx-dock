// SPDX-License-Identifier: MIT
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {barGeometry, clamp, scrollLimit, stripWidth} from '../../dock/geometry.js';

test('scrolling stays inside what the adjustment can show', () => {
    assert.equal(scrollLimit({upper: 900, page_size: 300}), 600);
    assert.equal(scrollLimit({upper: 200, page_size: 300}), 0);
    assert.equal(clamp(-56, 0, 600), 0);
    assert.equal(clamp(250, 0, 600), 250);
    assert.equal(clamp(656, 0, 600), 600);
});

test('bar always touches the monitor bottom, including monitors with offsets', () => {
    for (const monitor of [
        {x: 0, y: 0, width: 1280, height: 720},
        {x: -1920, y: 320, width: 1920, height: 1080},
        {x: 2560, y: 0, width: 3840, height: 2160},
    ]) {
        for (const scale of [1, 1.25, 2]) {
            for (const contentHeight of [0, 120 * scale]) {
                const box = barGeometry(monitor, 40, scale, contentHeight);
                assert.equal(box.y + box.height, monitor.y + monitor.height);
                assert.equal(box.x, monitor.x);
                assert.equal(box.width, monitor.width);
                assert.ok(box.height >= contentHeight + 8 * scale);
            }
        }
    }
});
test('bar grows only when its content no longer fits', () => {
    const monitor = {x: 0, y: 0, width: 1280, height: 720};
    assert.equal(barGeometry(monitor, 40, 1, 40).height, 78);
    assert.equal(barGeometry(monitor, 40, 1, 90).height, 98);
});
test('dock leaves room for system controls with many favorites', () => {
    assert.ok(stripWidth(1280, 210, 330, 2000) <= 1280 - 210 - 330 - 48);
    assert.equal(stripWidth(1280, 210, 330, 300), 300);
    assert.ok(stripWidth(720, 190, 300, 1200) > 0);
    assert.ok(stripWidth(720, 190, 300, 1200) <= 182);
});
