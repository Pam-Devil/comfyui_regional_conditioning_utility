import { mask_ctx } from "../main.js";
export let brush = {
    brush_size: 20
}


export function drawLine(x1, y1, x2, y2) {

    const dx = x2 - x1;
    const dy = y2 - y1;

    const dist = Math.hypot(dx, dy);

    const steps = Math.max(1, Math.floor(dist / (brush.brush_size * 0.5)));

    for (let i = 0; i <= steps; i++) {

        const t = i / steps;

        const x = x1 + dx * t;
        const y = y1 + dy * t;

        drawBrush(x, y);
    }
}

export function drawBrush(x, y) {
    mask_ctx.save()
    mask_ctx.globalAlpha = 0.2;

    const g = mask_ctx.createRadialGradient(x, y, 0, x, y, brush.brush_size);

    g.addColorStop(0, "rgba(146, 78, 224, 0.2)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");

    mask_ctx.fillStyle = g;
    mask_ctx.beginPath();
    mask_ctx.arc(x, y, brush.brush_size, 0, Math.PI * 2);
    mask_ctx.fill();


    mask_ctx.restore();

}