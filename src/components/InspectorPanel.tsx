import { motion } from 'framer-motion';
import type { DreamPoint } from '../types';
import '../styles/InspectorPanel.css';

interface InspectorPanelProps {
  selectedPoint: DreamPoint | null;
  onClose: () => void;
}

export function InspectorPanel({ selectedPoint, onClose }: InspectorPanelProps) {
  if (!selectedPoint) return null;

  return (
    <motion.div
      className="inspector-panel"
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 100 }}
    >
      <div className="inspector-header">
        <h3>Dream Inspector</h3>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="inspector-content">
        <div className="dream-meta">
          <div className="meta-item">
            <span className="meta-label">ID:</span>
            <span className="meta-value">{selectedPoint.id}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Cluster:</span>
            <span className="meta-value">{selectedPoint.cluster}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Coordinates:</span>
            <span className="meta-value">
              ({selectedPoint.coordinates.x.toFixed(2)}, {' '}
              {selectedPoint.coordinates.y.toFixed(2)}, {' '}
              {selectedPoint.coordinates.z.toFixed(2)})
            </span>
          </div>
        </div>

        <div className="dream-text-container">
          <h4>Dream Text</h4>
          <p className="dream-text">{selectedPoint.text}</p>
        </div>
      </div>
    </motion.div>
  );
}

