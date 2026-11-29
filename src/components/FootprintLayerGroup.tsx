import { getBoundsCenter, getBoundsFromPoints } from "@tscircuit/math-utils";
import type { Point } from "circuit-json";
import type { Footprint } from "../lib/types";

export interface FootprintLayerConfig {
	accent: string;
	fillOpacity: number;
	footprint: Footprint;
	label: string;
}

export function FootprintLayerGroup({
	layer,
	showLabels,
}: {
	layer: FootprintLayerConfig;
	showLabels: boolean;
}) {
	const copperProps = {
		fill: layer.accent,
		fillOpacity: layer.fillOpacity,
		stroke: layer.accent,
		strokeOpacity: Math.min(layer.fillOpacity + 0.16, 1),
		strokeWidth: 0.06,
	};
	const holeProps = {
		fill: "#020617",
		fillOpacity: 0.96,
		stroke: layer.accent,
		strokeOpacity: 0.92,
		strokeWidth: 0.07,
	};

	return (
		<g
			transform={`translate(${layer.footprint.x ?? 0} ${-(layer.footprint.y ?? 0)})`}
		>
			<g
				transform={
					layer.footprint.rotation
						? `rotate(${-layer.footprint.rotation})`
						: undefined
				}
			>
				{layer.footprint.pads.map((pad, padIndex) => {
					const padId =
						pad.type === "pcb_smtpad"
							? pad.pcb_smtpad_id
							: pad.pcb_plated_hole_id;

					let center: Point = { x: pad.x, y: pad.y };
					if (
						pad.type === "pcb_smtpad" &&
						pad.shape === "polygon" &&
						pad.points.length > 0
					) {
						const bounds = getBoundsFromPoints([...pad.points]);
						if (bounds) center = getBoundsCenter(bounds);
					} else if (
						pad.type === "pcb_plated_hole" &&
						pad.shape === "hole_with_polygon_pad" &&
						pad.pad_outline.length > 0
					) {
						const bounds = getBoundsFromPoints([...pad.pad_outline]);
						if (bounds) {
							const localCenter = getBoundsCenter(bounds);
							center = { x: pad.x + localCenter.x, y: pad.y + localCenter.y };
						}
					}

					let copperNode = null;
					let drillNode = null;

					if (pad.type === "pcb_smtpad") {
						if (pad.shape === "circle") {
							copperNode = (
								<ellipse
									{...copperProps}
									cx={pad.x}
									cy={-pad.y}
									rx={pad.radius}
									ry={pad.radius}
								/>
							);
						} else if (pad.shape === "polygon") {
							copperNode = (
								<polygon
									{...copperProps}
									points={pad.points
										.map((point) => `${point.x},${-point.y}`)
										.join(" ")}
								/>
							);
						} else {
							const isPill =
								pad.shape === "pill" || pad.shape === "rotated_pill";
							const rawRadius = isPill
								? Math.min(pad.width, pad.height) / 2
								: Math.max(
										0,
										Math.min(
											pad.corner_radius ?? pad.rect_border_radius ?? 0,
											pad.width / 2,
											pad.height / 2,
										),
									);
							const rot =
								pad.shape === "rotated_rect" || pad.shape === "rotated_pill"
									? pad.ccw_rotation
									: undefined;
							copperNode = (
								<rect
									{...copperProps}
									x={pad.x - pad.width / 2}
									y={-pad.y - pad.height / 2}
									width={pad.width}
									height={pad.height}
									rx={rawRadius}
									transform={
										rot ? `rotate(${-rot} ${pad.x} ${-pad.y})` : undefined
									}
								/>
							);
						}
					} else {
						if (pad.shape === "circle") {
							copperNode = (
								<ellipse
									{...copperProps}
									cx={pad.x}
									cy={-pad.y}
									rx={pad.outer_diameter / 2}
									ry={pad.outer_diameter / 2}
								/>
							);
							drillNode = (
								<ellipse
									{...holeProps}
									cx={pad.x}
									cy={-pad.y}
									rx={pad.hole_diameter / 2}
									ry={pad.hole_diameter / 2}
								/>
							);
						} else if (pad.shape === "oval") {
							const rot = pad.ccw_rotation;
							const rotStr = rot
								? `rotate(${-rot} ${pad.x} ${-pad.y})`
								: undefined;
							copperNode = (
								<ellipse
									{...copperProps}
									cx={pad.x}
									cy={-pad.y}
									rx={pad.outer_width / 2}
									ry={pad.outer_height / 2}
									transform={rotStr}
								/>
							);
							drillNode = (
								<ellipse
									{...holeProps}
									cx={pad.x}
									cy={-pad.y}
									rx={pad.hole_width / 2}
									ry={pad.hole_height / 2}
									transform={rotStr}
								/>
							);
						} else if (pad.shape === "pill") {
							const rot = pad.ccw_rotation;
							const rotStr = rot
								? `rotate(${-rot} ${pad.x} ${-pad.y})`
								: undefined;
							copperNode = (
								<rect
									{...copperProps}
									x={pad.x - pad.outer_width / 2}
									y={-pad.y - pad.outer_height / 2}
									width={pad.outer_width}
									height={pad.outer_height}
									rx={Math.min(pad.outer_width, pad.outer_height) / 2}
									transform={rotStr}
								/>
							);
							drillNode = (
								<rect
									{...holeProps}
									x={pad.x - pad.hole_width / 2}
									y={-pad.y - pad.hole_height / 2}
									width={pad.hole_width}
									height={pad.hole_height}
									rx={Math.min(pad.hole_width, pad.hole_height) / 2}
									transform={rotStr}
								/>
							);
						} else if (pad.shape === "hole_with_polygon_pad") {
							copperNode = (
								<polygon
									{...copperProps}
									points={pad.pad_outline
										.map((pt) => `${pt.x + pad.x},${-(pt.y + pad.y)}`)
										.join(" ")}
								/>
							);
							const hx = pad.x + pad.hole_offset_x;
							const hy = pad.y + pad.hole_offset_y;
							const diameter = pad.hole_diameter ?? 0;
							const hw = pad.hole_width ?? diameter;
							const hh = pad.hole_height ?? diameter;
							if (pad.hole_shape === "circle" || pad.hole_shape === "oval") {
								const rot =
									pad.hole_shape === "oval" ? pad.ccw_rotation : undefined;
								drillNode = (
									<ellipse
										{...holeProps}
										cx={hx}
										cy={-hy}
										rx={hw / 2}
										ry={hh / 2}
										transform={rot ? `rotate(${-rot} ${hx} ${-hy})` : undefined}
									/>
								);
							} else {
								const rot =
									pad.hole_shape === "rotated_pill" ? pad.ccw_rotation : 0;
								drillNode = (
									<rect
										{...holeProps}
										x={hx - hw / 2}
										y={-hy - hh / 2}
										width={hw}
										height={hh}
										rx={Math.min(hw, hh) / 2}
										transform={rot ? `rotate(${-rot} ${hx} ${-hy})` : undefined}
									/>
								);
							}
						} else {
							const padRx = Math.max(
								0,
								Math.min(
									pad.rect_border_radius ?? 0,
									pad.rect_pad_width / 2,
									pad.rect_pad_height / 2,
								),
							);
							const padRot =
								pad.shape === "circular_hole_with_rect_pad" ||
								pad.shape === "rotated_pill_hole_with_rect_pad"
									? pad.rect_ccw_rotation
									: undefined;
							copperNode = (
								<rect
									{...copperProps}
									x={pad.x - pad.rect_pad_width / 2}
									y={-pad.y - pad.rect_pad_height / 2}
									width={pad.rect_pad_width}
									height={pad.rect_pad_height}
									rx={padRx}
									transform={
										padRot ? `rotate(${-padRot} ${pad.x} ${-pad.y})` : undefined
									}
								/>
							);
							const hx = pad.x + pad.hole_offset_x;
							const hy = pad.y + pad.hole_offset_y;
							if (pad.shape === "circular_hole_with_rect_pad") {
								drillNode = (
									<ellipse
										{...holeProps}
										cx={hx}
										cy={-hy}
										rx={pad.hole_diameter / 2}
										ry={pad.hole_diameter / 2}
									/>
								);
							} else {
								const drillRot =
									pad.shape === "rotated_pill_hole_with_rect_pad"
										? pad.hole_ccw_rotation
										: undefined;
								drillNode = (
									<rect
										{...holeProps}
										x={hx - pad.hole_width / 2}
										y={-hy - pad.hole_height / 2}
										width={pad.hole_width}
										height={pad.hole_height}
										rx={Math.min(pad.hole_width, pad.hole_height) / 2}
										transform={
											drillRot ? `rotate(${-drillRot} ${hx} ${-hy})` : undefined
										}
									/>
								);
							}
						}
					}

					return (
						<g key={`${padId || pad.port_hints?.join("-") || padIndex}`}>
							{copperNode}
							{drillNode}
							{showLabels ? (
								<text
									x={center.x}
									y={-center.y}
									transform={
										layer.footprint.rotation
											? `rotate(${layer.footprint.rotation} ${center.x} ${-center.y})`
											: undefined
									}
									fill="rgba(248,250,252,0.88)"
									fontSize="0.24"
									fontFamily="ui-monospace, SFMono-Regular, monospace"
									textAnchor="middle"
									dominantBaseline="middle"
								>
									{pad.port_hints?.[0] ?? padId}
								</text>
							) : null}
						</g>
					);
				})}

				{layer.footprint.holes.map((hole, holeIndex) => {
					let node = null;
					if (hole.hole_shape === "circle") {
						node = (
							<ellipse
								{...holeProps}
								cx={hole.x}
								cy={-hole.y}
								rx={hole.hole_diameter / 2}
								ry={hole.hole_diameter / 2}
							/>
						);
					} else if (hole.hole_shape === "oval") {
						node = (
							<ellipse
								{...holeProps}
								cx={hole.x}
								cy={-hole.y}
								rx={hole.hole_width / 2}
								ry={hole.hole_height / 2}
							/>
						);
					} else if (hole.hole_shape === "square") {
						node = (
							<rect
								{...holeProps}
								x={hole.x - hole.hole_diameter / 2}
								y={-hole.y - hole.hole_diameter / 2}
								width={hole.hole_diameter}
								height={hole.hole_diameter}
								rx={0}
							/>
						);
					} else {
						const isPill =
							hole.hole_shape === "pill" || hole.hole_shape === "rotated_pill";
						const rot =
							hole.hole_shape === "rotated_pill"
								? hole.ccw_rotation
								: undefined;
						node = (
							<rect
								{...holeProps}
								x={hole.x - hole.hole_width / 2}
								y={-hole.y - hole.hole_height / 2}
								width={hole.hole_width}
								height={hole.hole_height}
								rx={
									isPill ? Math.min(hole.hole_width, hole.hole_height) / 2 : 0
								}
								transform={
									rot ? `rotate(${-rot} ${hole.x} ${-hole.y})` : undefined
								}
							/>
						);
					}
					return <g key={hole.pcb_hole_id || `hole-${holeIndex}`}>{node}</g>;
				})}

				{layer.footprint.vias.map((via, viaIndex) => (
					<g
						data-element-type="pcb_via"
						data-pcb-via-id={via.pcb_via_id}
						key={via.pcb_via_id || `via-${viaIndex}`}
					>
						<ellipse
							{...copperProps}
							cx={via.x}
							cy={-via.y}
							rx={via.outer_diameter / 2}
							ry={via.outer_diameter / 2}
						/>
						<ellipse
							{...holeProps}
							cx={via.x}
							cy={-via.y}
							rx={via.hole_diameter / 2}
							ry={via.hole_diameter / 2}
						/>
					</g>
				))}
			</g>
		</g>
	);
}
