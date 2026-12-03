import React, { useState } from 'react';
import { gameConfig } from '../config/gameConfig';

interface TargetAvatarProps {
  size: number;
  className?: string;
  alt?: string;
}

export const TargetAvatar: React.FC<TargetAvatarProps> = ({
  size,
  className = '',
  alt = `${gameConfig.APP_NAME} target`,
}) => {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`target-frame ${className}`}
      style={{ width: size, height: size }}
    >
      {!hasError ? (
        <img
          src={gameConfig.TARGET_IMAGE}
          alt={alt}
          className="target-frame__img"
          draggable={false}
          onError={() => setHasError(true)}
        />
      ) : (
        <svg
          className="target-frame__fallback"
          viewBox="0 0 120 120"
          role="img"
          aria-label={alt}
        >
          <circle cx="60" cy="60" r="58" fill="#FFF3E6" />
          <circle cx="60" cy="60" r="46" fill="#FF6B6B" />
          <circle cx="60" cy="60" r="32" fill="#FFFDF9" />
          <circle cx="60" cy="60" r="18" fill="#FF9F1C" />
          <circle cx="60" cy="60" r="7" fill="#FF6B6B" />
        </svg>
      )}
    </div>
  );
};
