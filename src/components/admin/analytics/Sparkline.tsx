import React from "react";

interface SparklineProps {
    values: number[];
    width?: number;
    height?: number;
}

/** Minimal trend line; a single point or all zeros draws a flat baseline. */
export default function Sparkline({ values, width = 80, height = 24 }: SparklineProps) {
    const max = Math.max(...values, 1);
    const step = values.length > 1 ? width / (values.length - 1) : 0;
    const points = values
        .map((value, index) => {
            const x = index * step;
            const y = height - 2 - (value / max) * (height - 4);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    return (
        <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Views trend"
            className="text-primary"
        >
            <polyline
                points={points || `0,${height - 2} ${width},${height - 2}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinejoin="round"
            />
        </svg>
    );
}
