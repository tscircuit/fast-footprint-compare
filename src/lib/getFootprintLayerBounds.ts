import type { Bounds } from "@tscircuit/math-utils";
import { collectFootprintShapes } from "./collectFootprintShapes";
import type { Footprint } from "./types";

export function getFootprintLayerBounds(footprint: Footprint): Bounds {
	const rotDeg = footprint.rotation ?? 0;
	const rotRad = (rotDeg * Math.PI) / 180;
	const cosF = Math.cos(rotRad);
	const sinF = Math.sin(rotRad);
	const tx = footprint.x ?? 0;
	const ty = footprint.y ?? 0;

	const { shapes, localPolygonPoints } = collectFootprintShapes(footprint);

	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;
	let hasBounds = false;

	for (const shape of shapes) {
		const cx = shape.x * cosF - shape.y * sinF + tx;
		const cy = shape.x * sinF + shape.y * cosF + ty;
		const phi = ((shape.rotation + rotDeg) * Math.PI) / 180;
		const cosPhi = Math.cos(phi);
		const sinPhi = Math.sin(phi);

		let halfX: number;
		let halfY: number;
		if (shape.kind === "ellipse") {
			halfX = Math.hypot(
				(shape.width / 2) * cosPhi,
				(shape.height / 2) * sinPhi,
			);
			halfY = Math.hypot(
				(shape.width / 2) * sinPhi,
				(shape.height / 2) * cosPhi,
			);
		} else {
			const r = shape.pill
				? Math.min(shape.width, shape.height) / 2
				: Math.max(
						0,
						Math.min(shape.cornerRadius, shape.width / 2, shape.height / 2),
					);
			const innerHalfW = Math.max(0, shape.width / 2 - r);
			const innerHalfH = Math.max(0, shape.height / 2 - r);
			halfX = innerHalfW * Math.abs(cosPhi) + innerHalfH * Math.abs(sinPhi) + r;
			halfY = innerHalfW * Math.abs(sinPhi) + innerHalfH * Math.abs(cosPhi) + r;
		}

		if (cx - halfX < minX) minX = cx - halfX;
		if (cx + halfX > maxX) maxX = cx + halfX;
		if (cy - halfY < minY) minY = cy - halfY;
		if (cy + halfY > maxY) maxY = cy + halfY;
		hasBounds = true;
	}

	for (const pt of localPolygonPoints) {
		const wx = pt.x * cosF - pt.y * sinF + tx;
		const wy = pt.x * sinF + pt.y * cosF + ty;
		if (wx < minX) minX = wx;
		if (wx > maxX) maxX = wx;
		if (wy < minY) minY = wy;
		if (wy > maxY) maxY = wy;
		hasBounds = true;
	}

	if (!hasBounds) {
		return {
			minX: tx - 0.5,
			maxX: tx + 0.5,
			minY: ty - 0.5,
			maxY: ty + 0.5,
		};
	}

	return { minX, maxX, minY, maxY };
}
