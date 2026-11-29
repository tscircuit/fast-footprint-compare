import { useId } from "react";
import { getBoundsFromPoints, type Bounds } from "@tscircuit/math-utils";
import { getFootprintLayerBounds } from "../lib/getFootprintLayerBounds";
import {
	FootprintLayerGroup,
	type FootprintLayerConfig,
} from "./FootprintLayerGroup";

interface FootprintSvgProps {
	layers: FootprintLayerConfig[];
	showLabels?: boolean;
}

export function FootprintSvg({ layers, showLabels = true }: FootprintSvgProps) {
	const patternId = useId().replace(/:/g, "");
	let merged: Bounds = { minX: -0.5, maxX: 0.5, minY: -0.5, maxY: 0.5 };
	if (layers.length > 0) {
		const cornerPoints = layers.flatMap((layer) => {
			const bound = getFootprintLayerBounds(layer.footprint);
			return [
				{ x: bound.minX, y: bound.minY },
				{ x: bound.maxX, y: bound.maxY },
			];
		});
		const computed = getBoundsFromPoints(cornerPoints);
		if (computed) merged = computed;
	}

	const mergedWidth = merged.maxX - merged.minX;
	const mergedHeight = merged.maxY - merged.minY;
	const padX = Math.max(mergedWidth * 0.18, 0.65);
	const padY = Math.max(mergedHeight * 0.18, 0.65);
	const paddedBounds = {
		maxX: merged.maxX + padX,
		maxY: merged.maxY + padY,
		minX: merged.minX - padX,
		minY: merged.minY - padY,
	};
	const viewWidth = paddedBounds.maxX - paddedBounds.minX;
	const viewHeight = paddedBounds.maxY - paddedBounds.minY;

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap gap-2">
				{layers.map((layer) => (
					<span
						className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600"
						key={layer.label}
					>
						<span
							className="h-2.5 w-2.5 rounded-full"
							style={{ background: layer.accent }}
						></span>
						{layer.label}
					</span>
				))}
			</div>
			<svg
				className="h-[340px] w-full rounded-2xl border border-slate-800 bg-slate-950 shadow-inner"
				viewBox={`${paddedBounds.minX} ${-paddedBounds.maxY} ${viewWidth} ${viewHeight}`}
				role="img"
				aria-label="Footprint preview"
			>
				<defs>
					<pattern
						id={patternId}
						width="0.5"
						height="0.5"
						patternUnits="userSpaceOnUse"
					>
						<path
							d="M 0.5 0 L 0 0 0 0.5"
							fill="none"
							stroke="rgba(255,255,255,0.06)"
							strokeWidth="0.02"
						/>
					</pattern>
				</defs>

				<rect
					x={paddedBounds.minX}
					y={-paddedBounds.maxY}
					width={viewWidth}
					height={viewHeight}
					fill={`url(#${patternId})`}
				/>
				<line
					x1={paddedBounds.minX}
					y1={0}
					x2={paddedBounds.maxX}
					y2={0}
					stroke="rgba(255,255,255,0.11)"
					strokeWidth="0.04"
				/>
				<line
					x1={0}
					y1={-paddedBounds.maxY}
					x2={0}
					y2={-paddedBounds.minY}
					stroke="rgba(255,255,255,0.11)"
					strokeWidth="0.04"
				/>

				{layers.map((layer) => (
					<FootprintLayerGroup
						key={layer.label}
						layer={layer}
						showLabels={showLabels}
					/>
				))}
			</svg>
		</div>
	);
}
