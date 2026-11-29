import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { FootprintSvg } from "../src/components/FootprintSvg.js";
import type { Footprint } from "../src/lib/types.js";

test("composes pad and footprint rotations without double-AABB inflation", () => {
	const footprint: Footprint = {
		holes: [],
		pads: [
			{
				ccw_rotation: -45,
				height: 1,
				layer: "top",
				pcb_smtpad_id: "bar-pad",
				shape: "rotated_rect",
				type: "pcb_smtpad",
				width: 6,
				x: 0,
				y: 0,
			},
		],
		rotation: 45,
		subtitle: "Composed rotation",
		title: "Composed rotation",
		vias: [],
	};

	const markup = renderToStaticMarkup(
		<FootprintSvg
			layers={[
				{
					accent: "#f59e0b",
					fillOpacity: 0.76,
					footprint,
					label: "Footprinter",
				},
			]}
		/>,
	);

	const viewBoxMatch = markup.match(/viewBox="([^"]+)"/);
	expect(viewBoxMatch).not.toBeNull();
	const [minX, minY, width, height] = viewBoxMatch![1]!.split(" ").map(Number);
	expect(minX).toBeCloseTo(-4.08, 2);
	expect(minY).toBeCloseTo(-1.15, 2);
	expect(width).toBeCloseTo(8.16, 2);
	expect(height).toBeCloseTo(2.3, 2);
});

test("includes offset plated-hole drills in viewBox and centers label on polygon pad outline", () => {
	const footprint: Footprint = {
		holes: [],
		pads: [
			{
				hole_diameter: 1,
				hole_offset_x: 8,
				hole_offset_y: 2,
				hole_shape: "circle",
				layers: ["top", "bottom"],
				pad_outline: [
					{ x: 4, y: 1 },
					{ x: 6, y: 1 },
					{ x: 6, y: 3 },
					{ x: 4, y: 3 },
				],
				pcb_plated_hole_id: "poly-hole",
				port_hints: ["pin1"],
				shape: "hole_with_polygon_pad",
				type: "pcb_plated_hole",
				x: 0,
				y: 0,
			},
		],
		subtitle: "Offset drill polygon pad",
		title: "Offset drill polygon pad",
		vias: [],
	};

	const markup = renderToStaticMarkup(
		<FootprintSvg
			layers={[
				{
					accent: "#06b6d4",
					fillOpacity: 0.76,
					footprint,
					label: "JLCPCB",
				},
			]}
		/>,
	);

	expect(markup).toContain('<text x="5" y="-2"');
	const viewBoxMatch = markup.match(/viewBox="([^"]+)"/);
	const [minX, , width] = viewBoxMatch![1]!.split(" ").map(Number);
	expect(minX!).toBeLessThanOrEqual(4);
	expect(minX! + width!).toBeGreaterThanOrEqual(8.5);
});
