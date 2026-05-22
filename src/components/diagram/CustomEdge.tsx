"use client";

import {
  BaseEdge,
  getBezierPath,
  type EdgeProps,
  type Edge,
} from "@xyflow/react";

/** Muted purple-gray palette for edges */
const MUTED_STROKE = "#4a4660";

export type CustomEdgeData = {
  async?: boolean;
  [key: string]: unknown;
};

export default function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  style = {},
  markerEnd,
  data,
}: EdgeProps<Edge<CustomEdgeData>>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const isAsync = (data as Record<string, unknown>)?.async === true;

  const mergedStyle: React.CSSProperties = {
    stroke: MUTED_STROKE,
    strokeWidth: 1.5,
    ...(isAsync ? { strokeDasharray: "8 4" } : {}),
    ...style,
  };

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={mergedStyle} markerEnd={markerEnd} />
      {label && (
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          dominantBaseline="central"
          style={{
            fontSize: 10,
            fill: "#7c7a91",
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          {String(label)}
        </text>
      )}
    </>
  );
}
