import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { DreamPoint } from '../types';
import '../styles/DreamListPanel.css';

interface DreamListPanelProps {
  points: DreamPoint[];
  selectedPoint: DreamPoint | null;
  onDreamSelect: (point: DreamPoint) => void;
  onClose: () => void;
  onFocusPoint?: (point: DreamPoint) => void;
}

// Helper to get the most up-to-date point data
function getCurrentPoint(points: DreamPoint[], selectedPoint: DreamPoint | null): DreamPoint | null {
  if (!selectedPoint) return null;
  // Find the point in the points array to get the latest data
  const currentPoint = points.find((p) => p.id === selectedPoint.id);
  return currentPoint || selectedPoint;
}

type TabType = 'list' | 'inspector';

export function DreamListPanel({
  points,
  selectedPoint,
  onDreamSelect,
  onClose,
  onFocusPoint,
}: DreamListPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const filteredPoints = useMemo(() => {
    if (!searchQuery.trim()) return points;
    
    const query = searchQuery.toLowerCase();
    return points.filter((point) =>
      point.text.toLowerCase().includes(query) ||
      point.id.toString().includes(query) ||
      point.cluster.toString().includes(query)
    );
  }, [points, searchQuery]);

  const paginatedPoints = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredPoints.slice(start, end);
  }, [filteredPoints, currentPage]);

  const totalPages = Math.ceil(filteredPoints.length / itemsPerPage);

  const handleDreamClick = (point: DreamPoint) => {
    onDreamSelect(point);
    setActiveTab('inspector');
  };

  // Switch to inspector when a dream is selected from the 3D view
  useEffect(() => {
    if (selectedPoint) {
      setActiveTab('inspector');
    }
  }, [selectedPoint?.id]);

  return (
    <motion.div
      className="dream-list-panel"
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 100 }}
    >
      <div className="panel-header">
        <div className="tabs">
          <button
            className={`tab-button ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            Dream List
          </button>
          <button
            className={`tab-button ${activeTab === 'inspector' ? 'active' : ''}`}
            onClick={() => setActiveTab('inspector')}
            disabled={!selectedPoint}
          >
            Inspector
          </button>
        </div>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="panel-content">
        <AnimatePresence mode="wait">
          {activeTab === 'list' ? (
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="dream-list-content"
            >
              <div className="search-container">
                <input
                  type="text"
                  placeholder="Search dreams by text, ID, or cluster..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="search-input"
                />
                <div className="search-info">
                  {filteredPoints.length} of {points.length} dreams
                </div>
              </div>

              <div className="dream-list">
                {paginatedPoints.map((point) => (
                  <motion.div
                    key={point.id}
                    className={`dream-item ${selectedPoint?.id === point.id ? 'selected' : ''}`}
                    onClick={() => handleDreamClick(point)}
                    whileHover={{ x: 4 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="dream-item-header">
                      <span className="dream-id">#{point.id}</span>
                      <span className="dream-cluster">Cluster {point.cluster}</span>
                    </div>
                    <p className="dream-preview">
                      {point.text.length > 150
                        ? `${point.text.substring(0, 150)}...`
                        : point.text}
                    </p>
                    <div className="dream-coords">
                      ({point.coordinates.x.toFixed(2)}, {point.coordinates.y.toFixed(2)}, {point.coordinates.z.toFixed(2)})
                    </div>
                  </motion.div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="page-btn"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    ← Prev
                  </button>
                  <span className="page-info">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="page-btn"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next →
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="inspector"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="inspector-content"
            >
              {(() => {
                const currentPoint = getCurrentPoint(points, selectedPoint);
                if (!currentPoint) return null;
                
                return (
                  <>
                    <div className="dream-meta">
                      <div className="meta-item">
                        <span className="meta-label">ID:</span>
                        <span className="meta-value">{currentPoint.id}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Cluster:</span>
                        <span className="meta-value">{currentPoint.cluster}</span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Coordinates:</span>
                        <span className="meta-value">
                          ({currentPoint.coordinates.x.toFixed(2)}, {' '}
                          {currentPoint.coordinates.y.toFixed(2)}, {' '}
                          {currentPoint.coordinates.z.toFixed(2)})
                        </span>
                      </div>
                    </div>

                    {Array.isArray(currentPoint.pcScores) && currentPoint.pcScores.length >= 10 ? (
                      <div className="pc-scores-container">
                        <h4 className="pc-scores-title">Principal Component Scores</h4>
                        <div className="pc-scores-grid">
                          {currentPoint.pcScores.slice(0, 10).map((score, index) => (
                            <div key={index} className="pc-score-item">
                              <span className="pc-label">PC {index + 1}:</span>
                              <span className="pc-value">{typeof score === 'number' ? score.toFixed(3) : 'N/A'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="pc-scores-container" style={{ padding: '12px', textAlign: 'center' }}>
                        <span style={{ color: '#00ffff88', fontSize: '12px' }}>
                          PC scores not available for this dream (ID: {currentPoint.id})
                          {currentPoint.pcScores ? ` - Found ${currentPoint.pcScores.length || 0} scores` : ' - No pcScores property'}
                        </span>
                      </div>
                    )}
                  </>
                );
              })()}

              {selectedPoint ? (
                <>
                  {onFocusPoint && (
                    <div className="focus-button-container">
                      <button
                        className="focus-button"
                        onClick={() => onFocusPoint(selectedPoint)}
                        title="Focus camera on this point in the 3D graph"
                      >
                        🎯 Take me to the cube
                      </button>
                    </div>
                  )}

                  <div className="dream-text-container">
                    <h4>Dream Text</h4>
                    <p className="dream-text">{selectedPoint.text}</p>
                  </div>
                </>
              ) : (
                <div className="no-selection">
                  <p>Select a dream from the list to view details</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

