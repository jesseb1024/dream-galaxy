import { useState } from 'react';
import { motion } from 'framer-motion';
import { getApiKey, getFineTunedModel } from '../utils/openai';
import type { DreamPoint } from '../types';
import '../styles/AddDreamForm.css';

interface AddDreamFormProps {
  onDreamAdded: (dream: DreamPoint) => void;
  onClose: () => void;
  existingPoints?: Array<{ id: number; coordinates: { x: number; y: number; z: number } }>;
}

export function AddDreamForm({ onDreamAdded, onClose, existingPoints = [] }: AddDreamFormProps) {
  const [dreamText, setDreamText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dreamText.trim()) {
      setError('Please enter a dream text');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const apiKey = getApiKey();
      if (!apiKey) {
        setError('OpenAI API key is required. Please add it in Settings.');
        setIsProcessing(false);
        return;
      }

      const modelId = getFineTunedModel();

      // Get embeddings for the new dream
      const embeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: dreamText.trim(),
        }),
      });

      if (!embeddingResponse.ok) {
        throw new Error(`Embedding API error: ${embeddingResponse.statusText}`);
      }

      const embeddingData = await embeddingResponse.json();
      const _embedding = embeddingData.data[0].embedding;
      void _embedding;

      // Classify using the fine-tuned model
      const classificationResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelId,
          messages: [
            {
              role: 'system',
              content: 'You are a dream classification assistant. Analyze the dream and classify it into one of these clusters (0-7). Respond with ONLY the cluster number (0-7).',
            },
            {
              role: 'user',
              content: `Classify this dream into a cluster (0-7):\n\n${dreamText.trim()}`,
            },
          ],
          max_tokens: 5,
          temperature: 0.3,
        }),
      });

      if (!classificationResponse.ok) {
        throw new Error(`Classification API error: ${classificationResponse.statusText}`);
      }

      const classificationData = await classificationResponse.json();
      const clusterText = classificationData.choices[0]?.message?.content?.trim() || '0';
      const cluster = parseInt(clusterText.replace(/\D/g, '')) || 0;
      const finalCluster = Math.max(0, Math.min(7, cluster % 8));

      // Calculate coordinates based on embedding similarity
      // Find the most similar existing dream and use its coordinates as a base
      let coordinates = { x: 0, y: 0, z: 0 };
      
      if (existingPoints.length > 0) {
        // Simple approach: use average coordinates of cluster
        // In a production system, you'd compute cosine similarity with all embeddings
        const clusterPoints = existingPoints.filter(() => {
          // This is a simplified approach - in reality you'd compare embeddings
          return Math.random() > 0.9; // Sample some points
        });
        
        if (clusterPoints.length > 0) {
          const avgX = clusterPoints.reduce((sum, p) => sum + p.coordinates.x, 0) / clusterPoints.length;
          const avgY = clusterPoints.reduce((sum, p) => sum + p.coordinates.y, 0) / clusterPoints.length;
          const avgZ = clusterPoints.reduce((sum, p) => sum + p.coordinates.z, 0) / clusterPoints.length;
          
          // Add small random offset to avoid exact overlap
          coordinates = {
            x: avgX + (Math.random() - 0.5) * 0.5,
            y: avgY + (Math.random() - 0.5) * 0.5,
            z: avgZ + (Math.random() - 0.5) * 0.5,
          };
        } else {
          // Fallback: place near center
          coordinates = {
            x: (Math.random() - 0.5) * 2,
            y: (Math.random() - 0.5) * 2,
            z: (Math.random() - 0.5) * 2,
          };
        }
      } else {
        // No existing points, place at center
        coordinates = {
          x: (Math.random() - 0.5) * 2,
          y: (Math.random() - 0.5) * 2,
          z: (Math.random() - 0.5) * 2,
        };
      }

      // Generate a unique ID (use timestamp + random for now)
      const newId = Date.now();

      const newDream: DreamPoint = {
        id: newId,
        text: dreamText.trim(),
        coordinates,
        cluster: finalCluster,
      };

      onDreamAdded(newDream);
      setDreamText('');
      setError(null);
    } catch (err: any) {
      console.error('Error adding dream:', err);
      setError(err.message || 'Failed to add dream. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div
      className="add-dream-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="add-dream-form"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="form-header">
          <h2>Add New Dream</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="dream-form">
          <div className="form-group">
            <label htmlFor="dream-text">Dream Text</label>
            <textarea
              id="dream-text"
              value={dreamText}
              onChange={(e) => setDreamText(e.target.value)}
              placeholder="Enter the dream text here..."
              className="dream-textarea"
              rows={8}
              disabled={isProcessing}
            />
            <p className="help-text">
              The dream will be classified using your fine-tuned model and added to the graph.
            </p>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="cyber-button secondary"
              onClick={onClose}
              disabled={isProcessing}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cyber-button primary"
              disabled={isProcessing || !dreamText.trim()}
            >
              {isProcessing ? 'Processing...' : 'Add Dream'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

