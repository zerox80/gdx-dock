// SPDX-License-Identifier: MIT
export function clamp(value, lower, upper) {
    return Math.max(lower, Math.min(value, upper));
}

// The furthest a scroll adjustment can move; zero while everything fits.
export function scrollLimit(adjustment) {
    return Math.max(0, adjustment.upper - adjustment.page_size);
}

export function barGeometry(monitor, iconSize, scale = 1, contentHeight = 0) {
    // Enlarged text and system controls must remain inside the reserved bar.
    const height = Math.max(Math.round((iconSize + 38) * scale), contentHeight + 8 * scale);
    return {x: monitor.x, y: monitor.y + monitor.height - height,
        width: monitor.width, height};
}

export function stripWidth(width, left, right, natural, scale = 1) {
    const available = Math.max(1, width - left - right - 48 * scale);
    // Center relative to the screen while both wings have enough room.
    const centered = width - 2 * Math.max(left, right) - 48 * scale;
    return Math.max(1, Math.min(natural, centered >= 180 * scale ? centered : available));
}
