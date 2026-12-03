import React from 'react';

const SHAPES = [
  { id: 1, kind: 'circle', size: 84, left: '6%', top: '12%', color: 'rgba(255, 138, 128, 0.18)', duration: '18s', delay: '0s' },
  { id: 2, kind: 'circle', size: 120, left: '84%', top: '14%', color: 'rgba(255, 209, 102, 0.22)', duration: '22s', delay: '-4s' },
  { id: 3, kind: 'circle', size: 58, left: '16%', top: '72%', color: 'rgba(78, 205, 196, 0.18)', duration: '16s', delay: '-7s' },
  { id: 4, kind: 'circle', size: 96, left: '78%', top: '70%', color: 'rgba(167, 139, 250, 0.15)', duration: '20s', delay: '-2s' },
  { id: 5, kind: 'star', size: 28, left: '28%', top: '20%', color: 'rgba(255, 159, 28, 0.28)', duration: '14s', delay: '-3s' },
  { id: 6, kind: 'star', size: 22, left: '68%', top: '34%', color: 'rgba(255, 107, 107, 0.26)', duration: '15s', delay: '-6s' },
  { id: 7, kind: 'star', size: 26, left: '48%', top: '82%', color: 'rgba(46, 196, 182, 0.28)', duration: '17s', delay: '-5s' },
  { id: 8, kind: 'ring', size: 64, left: '90%', top: '46%', color: 'rgba(255, 107, 107, 0.14)', duration: '21s', delay: '-9s' },
];

export const BackgroundShapes: React.FC = React.memo(() => {
  return (
    <div className="bg-shapes" aria-hidden="true">
      {SHAPES.map((shape) => {
        if (shape.kind === 'star') {
          return (
            <svg
              key={shape.id}
              className="bg-shape bg-shape--float"
              style={{
                width: shape.size,
                height: shape.size,
                left: shape.left,
                top: shape.top,
                animationDuration: shape.duration,
                animationDelay: shape.delay,
              }}
              viewBox="0 0 24 24"
              fill={shape.color}
            >
              <path d="M12 2l2.6 6.2L21 9l-4.8 4.4 1.3 6.6L12 16.7 6.5 20l1.3-6.6L3 9l6.4-.8L12 2z" />
            </svg>
          );
        }

        if (shape.kind === 'ring') {
          return (
            <div
              key={shape.id}
              className="bg-shape bg-shape--float"
              style={{
                width: shape.size,
                height: shape.size,
                left: shape.left,
                top: shape.top,
                borderRadius: '50%',
                border: `6px solid ${shape.color}`,
                animationDuration: shape.duration,
                animationDelay: shape.delay,
              }}
            />
          );
        }

        return (
          <div
            key={shape.id}
            className="bg-shape bg-shape--float"
            style={{
              width: shape.size,
              height: shape.size,
              left: shape.left,
              top: shape.top,
              borderRadius: '50%',
              backgroundColor: shape.color,
              animationDuration: shape.duration,
              animationDelay: shape.delay,
            }}
          />
        );
      })}
    </div>
  );
});
