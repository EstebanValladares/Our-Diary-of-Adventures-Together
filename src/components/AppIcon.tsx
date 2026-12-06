import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type AppIconName =
  | 'search'
  | 'log-out'
  | 'location'
  | 'chevron-down'
  | 'chevron-forward'
  | 'navigate'
  | 'time'
  | 'star'
  | 'map'
  | 'close'
  | 'close-circle'
  | 'locate'
  | 'man'
  | 'woman'
  | 'person'
  | 'mail'
  | 'lock'
  | 'eye'
  | 'eye-off'
  | 'arrow-forward'
  | 'alert-circle'
  | 'compass'
  | 'arrow-back'
  | 'camera'
  | 'images'
  | 'calendar'
  | 'plus'
  | 'trash'
  | 'sun'
  | 'cloud';

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
}

/**
 * Iconos vectoriales SVG inline (nunca dependen de fuentes .ttf externas,
 * por lo que jamás se ven como cuadros en Web, Android o iOS).
 */
export function AppIcon({ name, size = 18, color = '#191D2B' }: AppIconProps) {
  const strokeProps = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="7" {...strokeProps} />
          <Line x1="16.65" y1="16.65" x2="21" y2="21" {...strokeProps} />
        </>
      )}

      {name === 'log-out' && (
        <>
          <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...strokeProps} />
          <Polyline points="16 17 21 12 16 7" {...strokeProps} />
          <Line x1="21" y1="12" x2="9" y2="12" {...strokeProps} />
        </>
      )}

      {name === 'location' && (
        <>
          <Path
            d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"
            {...strokeProps}
          />
          <Circle cx="12" cy="11" r="2.2" fill={color} />
        </>
      )}

      {name === 'chevron-down' && <Polyline points="6 9 12 15 18 9" {...strokeProps} />}

      {name === 'chevron-forward' && <Polyline points="9 6 15 12 9 18" {...strokeProps} />}

      {name === 'navigate' && (
        <Path
          d="M3 11l18-8-8 18-2.5-7.5L3 11z"
          fill={color}
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      )}

      {name === 'time' && (
        <>
          <Circle cx="12" cy="12" r="9" {...strokeProps} />
          <Polyline points="12 7 12 12 15.5 14" {...strokeProps} />
        </>
      )}

      {name === 'star' && (
        <Path
          d="M12 3l2.7 5.5 6 .9-4.35 4.2 1 6L12 16.8 6.65 19.6l1-6L3.3 9.4l6-.9L12 3z"
          fill={color}
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      )}

      {name === 'map' && (
        <>
          <Path
            d="M3 6l6-2.5L15 6l6-2.5v14.5L15 20.5 9 18l-6 2.5V6z"
            {...strokeProps}
          />
          <Line x1="9" y1="3.5" x2="9" y2="18" {...strokeProps} />
          <Line x1="15" y1="6" x2="15" y2="20.5" {...strokeProps} />
        </>
      )}

      {name === 'close' && (
        <>
          <Line x1="18" y1="6" x2="6" y2="18" {...strokeProps} />
          <Line x1="6" y1="6" x2="18" y2="18" {...strokeProps} />
        </>
      )}

      {name === 'close-circle' && (
        <>
          <Circle cx="12" cy="12" r="9" {...strokeProps} />
          <Line x1="15" y1="9" x2="9" y2="15" {...strokeProps} />
          <Line x1="9" y1="9" x2="15" y2="15" {...strokeProps} />
        </>
      )}

      {name === 'locate' && (
        <>
          <Circle cx="12" cy="12" r="5" {...strokeProps} />
          <Circle cx="12" cy="12" r="1.5" fill={color} />
          <Line x1="12" y1="2" x2="12" y2="5" {...strokeProps} />
          <Line x1="12" y1="19" x2="12" y2="22" {...strokeProps} />
          <Line x1="2" y1="12" x2="5" y2="12" {...strokeProps} />
          <Line x1="19" y1="12" x2="22" y2="12" {...strokeProps} />
        </>
      )}

      {name === 'man' && (
        <>
          <Circle cx="10.5" cy="13.5" r="5.5" {...strokeProps} />
          <Line x1="14.5" y1="9.5" x2="20" y2="4" {...strokeProps} />
          <Polyline points="15 4 20 4 20 9" {...strokeProps} />
        </>
      )}

      {name === 'woman' && (
        <>
          <Circle cx="12" cy="9" r="5" {...strokeProps} />
          <Line x1="12" y1="14" x2="12" y2="21" {...strokeProps} />
          <Line x1="9" y1="18" x2="15" y2="18" {...strokeProps} />
        </>
      )}

      {name === 'person' && (
        <>
          <Circle cx="12" cy="8" r="4" {...strokeProps} />
          <Path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" {...strokeProps} />
        </>
      )}

      {name === 'mail' && (
        <>
          <Rect x="3" y="5" width="18" height="14" rx="2" {...strokeProps} />
          <Polyline points="3 7 12 13 21 7" {...strokeProps} />
        </>
      )}

      {name === 'lock' && (
        <>
          <Rect x="5" y="11" width="14" height="10" rx="2" {...strokeProps} />
          <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...strokeProps} />
        </>
      )}

      {name === 'eye' && (
        <>
          <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" {...strokeProps} />
          <Circle cx="12" cy="12" r="2.5" {...strokeProps} />
        </>
      )}

      {name === 'eye-off' && (
        <>
          <Path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" {...strokeProps} />
          <Line x1="4" y1="4" x2="20" y2="20" {...strokeProps} />
        </>
      )}

      {name === 'arrow-forward' && (
        <>
          <Line x1="5" y1="12" x2="19" y2="12" {...strokeProps} />
          <Polyline points="13 6 19 12 13 18" {...strokeProps} />
        </>
      )}

      {name === 'alert-circle' && (
        <>
          <Circle cx="12" cy="12" r="9" {...strokeProps} />
          <Line x1="12" y1="8" x2="12" y2="13" {...strokeProps} />
          <Circle cx="12" cy="16.5" r="1" fill={color} />
        </>
      )}

      {name === 'compass' && (
        <>
          <Circle cx="12" cy="12" r="9" {...strokeProps} />
          <Path
            d="M15.5 8.5l-2.2 5.2-5.2 2.2 2.2-5.2 5.2-2.2z"
            fill={color}
            stroke={color}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
        </>
      )}

      {name === 'arrow-back' && (
        <>
          <Line x1="19" y1="12" x2="5" y2="12" {...strokeProps} />
          <Polyline points="11 6 5 12 11 18" {...strokeProps} />
        </>
      )}

      {name === 'camera' && (
        <>
          <Path
            d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
            {...strokeProps}
          />
          <Circle cx="12" cy="13" r="4" {...strokeProps} />
        </>
      )}

      {name === 'images' && (
        <>
          <Rect x="3" y="3" width="18" height="18" rx="3" {...strokeProps} />
          <Circle cx="8.5" cy="8.5" r="1.5" fill={color} />
          <Polyline points="21 15 16 10 5 21" {...strokeProps} />
        </>
      )}

      {name === 'calendar' && (
        <>
          <Rect x="3" y="4" width="18" height="18" rx="2" {...strokeProps} />
          <Line x1="16" y1="2" x2="16" y2="6" {...strokeProps} />
          <Line x1="8" y1="2" x2="8" y2="6" {...strokeProps} />
          <Line x1="3" y1="10" x2="21" y2="10" {...strokeProps} />
        </>
      )}

      {name === 'plus' && (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...strokeProps} />
          <Line x1="5" y1="12" x2="19" y2="12" {...strokeProps} />
        </>
      )}

      {name === 'trash' && (
        <>
          <Polyline points="3 6 5 6 21 6" {...strokeProps} />
          <Path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" {...strokeProps} />
          <Path d="M10 11v6M14 11v6" {...strokeProps} />
        </>
      )}

      {name === 'sun' && (
        <>
          <Circle cx="12" cy="12" r="4" {...strokeProps} />
          <Line x1="12" y1="2" x2="12" y2="4" {...strokeProps} />
          <Line x1="12" y1="20" x2="12" y2="22" {...strokeProps} />
          <Line x1="4.93" y1="4.93" x2="6.34" y2="6.34" {...strokeProps} />
          <Line x1="17.66" y1="17.66" x2="19.07" y2="19.07" {...strokeProps} />
          <Line x1="2" y1="12" x2="4" y2="12" {...strokeProps} />
          <Line x1="20" y1="12" x2="22" y2="12" {...strokeProps} />
          <Line x1="4.93" y1="19.07" x2="6.34" y2="17.66" {...strokeProps} />
          <Line x1="17.66" y1="6.34" x2="19.07" y2="4.93" {...strokeProps} />
        </>
      )}

      {name === 'cloud' && (
        <Path
          d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"
          {...strokeProps}
        />
      )}
    </Svg>
  );
}
