import type { Point } from "circuit-json";
import type { Footprint } from "./types";

export interface OrientedShape {
	kind: "ellipse" | "rect";
	x: number;
	y: number;
	width: number;
	height: number;
	rotation: number;
	cornerRadius: number;
	pill: boolean;
}

export function collectFootprintShapes(footprint: Footprint): {
	shapes: OrientedShape[];
	localPolygonPoints: Point[];
} {
	const shapes: OrientedShape[] = [];
	const localPolygonPoints: Point[] = [];

	for (const pad of footprint.pads) {
		if (pad.type === "pcb_smtpad") {
			switch (pad.shape) {
				case "circle":
					shapes.push({
						kind: "ellipse",
						x: pad.x,
						y: pad.y,
						width: pad.radius * 2,
						height: pad.radius * 2,
						rotation: 0,
						cornerRadius: 0,
						pill: false,
					});
					break;
				case "rect":
					shapes.push({
						kind: "rect",
						x: pad.x,
						y: pad.y,
						width: pad.width,
						height: pad.height,
						rotation: 0,
						cornerRadius: pad.corner_radius ?? pad.rect_border_radius ?? 0,
						pill: false,
					});
					break;
				case "rotated_rect":
					shapes.push({
						kind: "rect",
						x: pad.x,
						y: pad.y,
						width: pad.width,
						height: pad.height,
						rotation: pad.ccw_rotation,
						cornerRadius: pad.corner_radius ?? pad.rect_border_radius ?? 0,
						pill: false,
					});
					break;
				case "pill":
					shapes.push({
						kind: "rect",
						x: pad.x,
						y: pad.y,
						width: pad.width,
						height: pad.height,
						rotation: 0,
						cornerRadius: 0,
						pill: true,
					});
					break;
				case "rotated_pill":
					shapes.push({
						kind: "rect",
						x: pad.x,
						y: pad.y,
						width: pad.width,
						height: pad.height,
						rotation: pad.ccw_rotation,
						cornerRadius: 0,
						pill: true,
					});
					break;
				case "polygon":
					for (const pt of pad.points) localPolygonPoints.push(pt);
					break;
			}
		} else {
			switch (pad.shape) {
				case "circle":
					shapes.push(
						{
							kind: "ellipse",
							x: pad.x,
							y: pad.y,
							width: pad.outer_diameter,
							height: pad.outer_diameter,
							rotation: 0,
							cornerRadius: 0,
							pill: false,
						},
						{
							kind: "ellipse",
							x: pad.x,
							y: pad.y,
							width: pad.hole_diameter,
							height: pad.hole_diameter,
							rotation: 0,
							cornerRadius: 0,
							pill: false,
						},
					);
					break;
				case "oval":
					shapes.push(
						{
							kind: "ellipse",
							x: pad.x,
							y: pad.y,
							width: pad.outer_width,
							height: pad.outer_height,
							rotation: pad.ccw_rotation ?? 0,
							cornerRadius: 0,
							pill: false,
						},
						{
							kind: "ellipse",
							x: pad.x,
							y: pad.y,
							width: pad.hole_width,
							height: pad.hole_height,
							rotation: pad.ccw_rotation ?? 0,
							cornerRadius: 0,
							pill: false,
						},
					);
					break;
				case "pill":
					shapes.push(
						{
							kind: "rect",
							x: pad.x,
							y: pad.y,
							width: pad.outer_width,
							height: pad.outer_height,
							rotation: pad.ccw_rotation ?? 0,
							cornerRadius: 0,
							pill: true,
						},
						{
							kind: "rect",
							x: pad.x,
							y: pad.y,
							width: pad.hole_width,
							height: pad.hole_height,
							rotation: pad.ccw_rotation ?? 0,
							cornerRadius: 0,
							pill: true,
						},
					);
					break;
				case "circular_hole_with_rect_pad":
					shapes.push(
						{
							kind: "rect",
							x: pad.x,
							y: pad.y,
							width: pad.rect_pad_width,
							height: pad.rect_pad_height,
							rotation: pad.rect_ccw_rotation ?? 0,
							cornerRadius: pad.rect_border_radius ?? 0,
							pill: false,
						},
						{
							kind: "ellipse",
							x: pad.x + pad.hole_offset_x,
							y: pad.y + pad.hole_offset_y,
							width: pad.hole_diameter,
							height: pad.hole_diameter,
							rotation: 0,
							cornerRadius: 0,
							pill: false,
						},
					);
					break;
				case "pill_hole_with_rect_pad":
					shapes.push(
						{
							kind: "rect",
							x: pad.x,
							y: pad.y,
							width: pad.rect_pad_width,
							height: pad.rect_pad_height,
							rotation: 0,
							cornerRadius: pad.rect_border_radius ?? 0,
							pill: false,
						},
						{
							kind: "rect",
							x: pad.x + pad.hole_offset_x,
							y: pad.y + pad.hole_offset_y,
							width: pad.hole_width,
							height: pad.hole_height,
							rotation: 0,
							cornerRadius: 0,
							pill: true,
						},
					);
					break;
				case "rotated_pill_hole_with_rect_pad":
					shapes.push(
						{
							kind: "rect",
							x: pad.x,
							y: pad.y,
							width: pad.rect_pad_width,
							height: pad.rect_pad_height,
							rotation: pad.rect_ccw_rotation ?? 0,
							cornerRadius: pad.rect_border_radius ?? 0,
							pill: false,
						},
						{
							kind: "rect",
							x: pad.x + pad.hole_offset_x,
							y: pad.y + pad.hole_offset_y,
							width: pad.hole_width,
							height: pad.hole_height,
							rotation: pad.hole_ccw_rotation ?? 0,
							cornerRadius: 0,
							pill: true,
						},
					);
					break;
				case "hole_with_polygon_pad": {
					for (const pt of pad.pad_outline) {
						localPolygonPoints.push({ x: pad.x + pt.x, y: pad.y + pt.y });
					}
					const diameter = pad.hole_diameter ?? 0;
					const holeW = pad.hole_width ?? diameter;
					const holeH = pad.hole_height ?? diameter;
					const isEllipse =
						pad.hole_shape === "circle" || pad.hole_shape === "oval";
					shapes.push({
						kind: isEllipse ? "ellipse" : "rect",
						x: pad.x + pad.hole_offset_x,
						y: pad.y + pad.hole_offset_y,
						width: holeW,
						height: holeH,
						rotation:
							pad.hole_shape === "oval" || pad.hole_shape === "rotated_pill"
								? (pad.ccw_rotation ?? 0)
								: 0,
						cornerRadius: 0,
						pill: !isEllipse,
					});
					break;
				}
			}
		}
	}

	for (const hole of footprint.holes) {
		switch (hole.hole_shape) {
			case "circle":
			case "square":
				shapes.push({
					kind: hole.hole_shape === "circle" ? "ellipse" : "rect",
					x: hole.x,
					y: hole.y,
					width: hole.hole_diameter,
					height: hole.hole_diameter,
					rotation: 0,
					cornerRadius: 0,
					pill: false,
				});
				break;
			case "rect":
			case "oval":
			case "pill":
			case "rotated_pill":
				shapes.push({
					kind: hole.hole_shape === "oval" ? "ellipse" : "rect",
					x: hole.x,
					y: hole.y,
					width: hole.hole_width,
					height: hole.hole_height,
					rotation: hole.hole_shape === "rotated_pill" ? hole.ccw_rotation : 0,
					cornerRadius: 0,
					pill:
						hole.hole_shape === "pill" || hole.hole_shape === "rotated_pill",
				});
				break;
		}
	}

	for (const via of footprint.vias) {
		const diameter = Math.max(via.outer_diameter, via.hole_diameter);
		shapes.push({
			kind: "ellipse",
			x: via.x,
			y: via.y,
			width: diameter,
			height: diameter,
			rotation: 0,
			cornerRadius: 0,
			pill: false,
		});
	}

	return { shapes, localPolygonPoints };
}
