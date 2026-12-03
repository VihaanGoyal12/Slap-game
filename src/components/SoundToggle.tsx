import React from 'react';

interface SoundToggleProps {
  enabled: boolean;
  onToggle: () => void;
  compact?: boolean;
}

export const SoundToggle: React.FC<SoundToggleProps> = ({
  enabled,
  onToggle,
  compact = false,
}) => {
  return (
    <button
      type="button"
      className={`sound-toggle ${enabled ? 'sound-toggle--on' : 'sound-toggle--off'} ${
        compact ? 'sound-toggle--compact' : ''
      }`}
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute game sounds' : 'Unmute game sounds'}
      title={enabled ? 'Sound On (Click to mute)' : 'Sound Off (Click to unmute)'}
    >
      <span className="sound-toggle__icon" aria-hidden="true">
        {enabled ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        )}
      </span>
      {!compact && (
        <span className="sound-toggle__label">{enabled ? 'Sound On' : 'Muted'}</span>
      )}
    </button>
  );
};
