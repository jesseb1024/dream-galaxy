import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getApiKey, setApiKey, clearApiKey, getFineTunedModel, setFineTunedModel, clearFineTunedModel } from '../utils/openai';
import '../styles/SettingsPanel.css';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const [apiKey, setApiKeyState] = useState('');
  const [fineTunedModel, setFineTunedModelState] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const storedKey = getApiKey();
      const storedModel = getFineTunedModel();
      setApiKeyState(storedKey || '');
      setFineTunedModelState(storedModel || '');
    }
  }, [isOpen]);

  const handleSave = () => {
    setIsSaving(true);
    if (apiKey.trim()) {
      setApiKey(apiKey.trim());
    } else {
      clearApiKey();
    }
    if (fineTunedModel.trim()) {
      setFineTunedModel(fineTunedModel.trim());
    } else {
      clearFineTunedModel();
    }
    setTimeout(() => {
      setIsSaving(false);
      onClose();
    }, 300);
  };

  if (!isOpen) return null;

  return (
    <motion.div
      className="settings-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="settings-panel"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <h2>OpenAI API Settings</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="settings-content">
          <div className="input-group">
            <label htmlFor="api-key">API Key</label>
            <input
              id="api-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKeyState(e.target.value)}
              placeholder="sk-..."
              className="cyber-input"
            />
            <p className="help-text">
              Your API key is stored locally and never shared. Used for generating cluster labels.
            </p>
          </div>

          <div className="input-group">
            <label htmlFor="fine-tuned-model">Fine-Tuned Model ID</label>
            <input
              id="fine-tuned-model"
              type="text"
              value={fineTunedModel}
              onChange={(e) => setFineTunedModelState(e.target.value)}
              placeholder="ft:gpt-4o-mini-2024-07-18:jesstech:dreamanalysis:CvhCGOnQ"
              className="cyber-input"
            />
            <p className="help-text">
              Your fine-tuned model ID. Leave empty to use the default fine-tuned model.
            </p>
          </div>

          <div className="settings-actions">
            <button
              className="cyber-button secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="cyber-button primary"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

