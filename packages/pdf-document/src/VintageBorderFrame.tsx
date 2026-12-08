import React from 'react';
import { View, Svg, G, Path } from '@react-pdf/renderer';
import { VINTAGE_BORDER_PATHS } from './vintageBorderPaths.js';

export interface VintageBorderFrameProps {
  /** Border thickness in PDF points (default 20pt single, 14pt compact) */
  thicknessPt?: number;
  /** Approximate outer slip width in pt for motif repeat count calculation */
  widthPt?: number;
  /** Approximate outer slip height in pt for motif repeat count calculation */
  heightPt?: number;
}

const H_MOTIF_W = 401;
const H_MOTIF_H = 115;
const V_MOTIF_W = 115;
const V_MOTIF_H = 447; // Symmetrical central band (y: 295..742) for clean repeating vertical tiles

function BorderPathsGroup() {
  return (
    <G transform="translate(0, 1041) scale(0.1, -0.1)" fill="#1A1412">
      {VINTAGE_BORDER_PATHS.map((d, idx) => (
        <Path key={idx} d={d} fill="#1A1412" />
      ))}
    </G>
  );
}

/**
 * Proportion-preserving repeating decorative SVG border using @react-pdf/renderer native primitives.
 * - 4 fixed unstretched corners (115x115 SVG units)
 * - Repeating top/bottom horizontal motifs (aspect ratio preserved)
 * - Repeating left/right vertical motifs (aspect ratio preserved)
 */
export function VintageBorderFrame({
  thicknessPt = 20,
  widthPt = 436,
  heightPt = 340,
}: VintageBorderFrameProps) {
  const B = thicknessPt;
  const availW = Math.max(B * 2, widthPt - 2 * B);
  const availH = Math.max(B * 2, heightPt - 2 * B);

  const idealTileW = B * (H_MOTIF_W / H_MOTIF_H);
  const idealTileH = B * (V_MOTIF_H / V_MOTIF_W);

  const countH = Math.max(1, Math.round(availW / idealTileW));
  const countV = Math.max(1, Math.round(availH / idealTileH));
  const tilePctW = `${(100 / countH).toFixed(4)}%`;
  const tilePctH = `${(100 / countV).toFixed(4)}%`;

  const hIndices = Array.from({ length: countH }, (_, i) => i);
  const vIndices = Array.from({ length: countV }, (_, i) => i);

  return (
    <>
      {/* 4 Unstretched Corners */}
      <Svg
        viewBox="54 50 115 115"
        style={{ position: 'absolute', top: 0, left: 0, width: B, height: B }}
      >
        <BorderPathsGroup />
      </Svg>
      <Svg
        viewBox="570 50 115 115"
        style={{ position: 'absolute', top: 0, right: 0, width: B, height: B }}
      >
        <BorderPathsGroup />
      </Svg>
      <Svg
        viewBox="54 872 115 115"
        style={{ position: 'absolute', bottom: 0, left: 0, width: B, height: B }}
      >
        <BorderPathsGroup />
      </Svg>
      <Svg
        viewBox="570 872 115 115"
        style={{ position: 'absolute', bottom: 0, right: 0, width: B, height: B }}
      >
        <BorderPathsGroup />
      </Svg>

      {/* Repeating Top Edge Motifs (proportion-preserving) */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: B,
          right: B,
          height: B,
          flexDirection: 'row',
          overflow: 'hidden',
        }}
      >
        {hIndices.map((idx) => (
          <Svg
            key={`top-${idx}`}
            viewBox="169 50 401 115"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: tilePctW, height: B }}
          >
            <BorderPathsGroup />
          </Svg>
        ))}
      </View>

      {/* Repeating Bottom Edge Motifs (proportion-preserving) */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: B,
          right: B,
          height: B,
          flexDirection: 'row',
          overflow: 'hidden',
        }}
      >
        {hIndices.map((idx) => (
          <Svg
            key={`bot-${idx}`}
            viewBox="169 872 401 115"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: tilePctW, height: B }}
          >
            <BorderPathsGroup />
          </Svg>
        ))}
      </View>

      {/* Repeating Left Edge Motifs (proportion-preserving) */}
      <View
        style={{
          position: 'absolute',
          top: B,
          bottom: B,
          left: 0,
          width: B,
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {vIndices.map((idx) => (
          <Svg
            key={`left-${idx}`}
            viewBox="54 295 115 447"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: B, height: tilePctH }}
          >
            <BorderPathsGroup />
          </Svg>
        ))}
      </View>

      {/* Repeating Right Edge Motifs (proportion-preserving) */}
      <View
        style={{
          position: 'absolute',
          top: B,
          bottom: B,
          right: 0,
          width: B,
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {vIndices.map((idx) => (
          <Svg
            key={`right-${idx}`}
            viewBox="570 295 115 447"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: B, height: tilePctH }}
          >
            <BorderPathsGroup />
          </Svg>
        ))}
      </View>
    </>
  );
}
