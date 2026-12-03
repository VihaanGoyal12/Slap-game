import React, { useEffect, useRef, useState } from 'react';
import { gameConfig } from '../config/gameConfig';

interface NamePromptModalProps {
  isOpen: boolean;
  initialName: string | null;
  isFirstTimeStart: boolean;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

const NamePromptModalContent: React.FC<Omit<NamePromptModalProps, 'isOpen'>> = ({
  initialName,
  isFirstTimeStart,
  onConfirm,
  onCancel,
}) => {
  const [value, setValue] = useState(initialName ?? '');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(id);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim().replace(/\s+/g, ' ');
    if (cleaned.length < 1) {
      setError('Please enter a player name (1–24 characters).');
      return;
    }
    if (cleaned.length > 24) {
      setError('Keep your name under 24 characters.');
      return;
    }
    onConfirm(cleaned);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="name-modal-title"
    >
      <div className="modal-card">
        <h2 id="name-modal-title" className="modal-title">
          {isFirstTimeStart ? `Welcome to ${gameConfig.APP_NAME}!` : 'Change Player Name'}
        </h2>
        <p className="modal-subtitle">
          {isFirstTimeStart
            ? 'Enter a nickname to save your best blasts on the leaderboard.'
            : 'Update the nickname displayed for your leaderboard scores.'}
        </p>

        <form onSubmit={handleSubmit} className="modal-form">
          <input
            ref={inputRef}
            type="text"
            className="modal-input"
            value={value}
            maxLength={24}
            placeholder="e.g. TurboTapper"
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            data-testid="player-name-input"
          />
          {error && <p className="modal-error">{error}</p>}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              data-testid="save-name-btn"
            >
              {isFirstTimeStart ? 'Save & Play!' : 'Save Name'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const NamePromptModal: React.FC<NamePromptModalProps> = ({
  isOpen,
  initialName,
  isFirstTimeStart,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;
  return (
    <NamePromptModalContent
      initialName={initialName}
      isFirstTimeStart={isFirstTimeStart}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
};
