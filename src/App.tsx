import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GalaxyView } from './components/GalaxyView';
import { AxisController } from './components/AxisController';
import { DreamListPanel } from './components/DreamListPanel';
import { MinimalPairViewer } from './components/MinimalPairViewer';
import { SettingsPanel } from './components/SettingsPanel';
import { AddDreamForm } from './components/AddDreamForm';
import { PCValidationGame } from './components/PCValidationGame';
import { loadDreamData, reshapeCoordinates, assignClusters } from './utils/dataLoader';
import { generateClusterLabel, getApiKey } from './utils/openai';
import { PRINCIPAL_COMPONENTS } from './utils/pcConstants';
import type { AppView, DreamPoint } from './types';
import './App.css';

function App() {
  const [dreamPoints, setDreamPoints] = useState<DreamPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPoint, setSelectedPoint] = useState<DreamPoint | null>(null);
  const [selectedX, setSelectedX] = useState(1);
  const [selectedY, setSelectedY] = useState(2);
  const [selectedZ, setSelectedZ] = useState(3);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDreamListOpen, setIsDreamListOpen] = useState(false);
  const [isAddDreamOpen, setIsAddDreamOpen] = useState(false);
  const [clusterLabels, setClusterLabels] = useState<Record<number, string>>({});
  const [isGeneratingLabel, setIsGeneratingLabel] = useState(false);
  const [vectorMultiplier, setVectorMultiplier] = useState(10);
  const [focusPoint, setFocusPoint] = useState<DreamPoint | null>(null);
  const [activeView, setActiveView] = useState<AppView>('galaxy');

  const [fullCoordinates, setFullCoordinates] = useState<number[][]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const { dreams, coordinates } = await loadDreamData();
      const reshaped = reshapeCoordinates(coordinates, 10);
      const clusters = assignClusters(reshaped, 8);

      console.log('Loaded coordinates shape:', reshaped.length, 'points');
      if (reshaped.length > 0) {
        console.log('First point PC scores:', reshaped[0]);
        console.log('First point PC scores length:', reshaped[0]?.length);
      }

      setFullCoordinates(reshaped);

      const points: DreamPoint[] = dreams.map((dream, index) => {
        const pcScores = reshaped[index];
        // Ensure we always set pcScores if we have data, even if it's an empty array (we'll check length in display)
        return {
          ...dream,
          coordinates: {
            x: pcScores?.[selectedX - 1] || 0,
            y: pcScores?.[selectedY - 1] || 0,
            z: pcScores?.[selectedZ - 1] || 0,
          },
          cluster: clusters[index] || 0,
          pcScores: Array.isArray(pcScores) ? pcScores : undefined,
        };
      });

      if (points.length > 0) {
        console.log('First dream point:', points[0]);
        console.log('First dream point PC scores:', points[0].pcScores);
        console.log('First dream point PC scores type:', typeof points[0].pcScores);
      }

      setDreamPoints(points);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAxisChange = (axis: 'x' | 'y' | 'z', pc: number) => {
    if (axis === 'x') setSelectedX(pc);
    else if (axis === 'y') setSelectedY(pc);
    else setSelectedZ(pc);
    // The useEffect will handle coordinate updates
  };

  const handlePointClick = async (point: DreamPoint | null) => {
    if (!point) {
      setSelectedPoint(null);
      return;
    }
    
    // Get the latest version of this point from dreamPoints to ensure it has all data including pcScores
    const latestPoint = dreamPoints.find((p) => p.id === point.id) || point;
    setSelectedPoint(latestPoint);
    setIsDreamListOpen(true);
    
    // Generate cluster label if we have a selected point and API key
    if (latestPoint && !clusterLabels[latestPoint.cluster]) {
      const apiKey = getApiKey();
      if (apiKey) {
        setIsGeneratingLabel(true);
        try {
          const clusterPoints = dreamPoints.filter((p) => p.cluster === latestPoint.cluster);
          const dreamTexts = clusterPoints.map((p) => p.text).slice(0, 10);
          const label = await generateClusterLabel(apiKey, dreamTexts);
          setClusterLabels((prev) => ({ ...prev, [latestPoint.cluster]: label }));
        } catch (error) {
          console.error('Failed to generate label:', error);
        } finally {
          setIsGeneratingLabel(false);
        }
      }
    }
  };

  const handleDreamAdded = (newDream: DreamPoint) => {
    // Add the new dream to the points array
    setDreamPoints((prev) => [...prev, newDream]);
    // Select it automatically
    setSelectedPoint(newDream);
    // Close the form
    setIsAddDreamOpen(false);
  };

  // Update coordinates when axes change and we have full data
  useEffect(() => {
    if (fullCoordinates.length > 0 && dreamPoints.length > 0) {
      setDreamPoints((prev) => {
        const updated = prev.map((point, index) => {
          // Only update coordinates for dreams that are in the original fullCoordinates array
          if (index < fullCoordinates.length && fullCoordinates[index]) {
            return {
              ...point,
              coordinates: {
                x: fullCoordinates[index][selectedX - 1] || 0,
                y: fullCoordinates[index][selectedY - 1] || 0,
                z: fullCoordinates[index][selectedZ - 1] || 0,
              },
              pcScores: fullCoordinates[index], // Ensure PC scores are always set
            };
          }
          // Keep coordinates for newly added dreams (they're not in fullCoordinates)
          return point;
        });
        
        // Update selectedPoint if it exists to use the latest data
        if (selectedPoint) {
          const selectedIndex = updated.findIndex((p) => p.id === selectedPoint.id);
          if (selectedIndex >= 0 && selectedIndex < fullCoordinates.length) {
            // Update selectedPoint with the new data
            setSelectedPoint(updated[selectedIndex]);
          }
        }
        
        return updated;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedX, selectedY, selectedZ, fullCoordinates.length]); // Only depend on length to avoid infinite loops

  const activeAxis = selectedX; // Use X axis for minimal pairs display

  if (isLoading) {
    return (
      <div className="loading-screen">
        <motion.div
          className="loading-spinner"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
        <h2>Loading Dream Semantic Galaxy...</h2>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">
          <span className="title-glow">Dream Semantic Galaxy</span>
        </h1>
        <div className="header-buttons">
          <button
            className={`header-button view-toggle ${activeView === 'galaxy' ? 'active' : ''}`}
            onClick={() => setActiveView('galaxy')}
            title="Galaxy View"
          >
            🌌
          </button>
          <button
            className={`header-button view-toggle ${activeView === 'validation' ? 'active' : ''}`}
            onClick={() => setActiveView('validation')}
            title="PC Validation Game"
          >
            🎯
          </button>
          {activeView === 'galaxy' && (
            <>
              <button
                className="header-button"
                onClick={() => setIsAddDreamOpen(true)}
                title="Add New Dream"
              >
                ➕
              </button>
              <button
                className={`header-button ${isDreamListOpen ? 'active' : ''}`}
                onClick={() => setIsDreamListOpen(!isDreamListOpen)}
                title="Dream List"
              >
                📋
              </button>
            </>
          )}
          <button
            className="settings-button"
            onClick={() => setIsSettingsOpen(true)}
            title="Settings"
          >
            ⚙️
          </button>
        </div>
      </header>

      <div className={`app-content ${activeView === 'validation' ? 'validation-mode' : ''}`}>
        {activeView === 'galaxy' && (
          <AxisController
            selectedX={selectedX}
            selectedY={selectedY}
            selectedZ={selectedZ}
            onAxisChange={handleAxisChange}
            principalComponents={PRINCIPAL_COMPONENTS}
            vectorMultiplier={vectorMultiplier}
            onVectorMultiplierChange={setVectorMultiplier}
          />
        )}

        <div className={`main-view ${activeView === 'validation' ? 'validation-view' : ''}`}>
          {activeView === 'galaxy' ? (
            <GalaxyView
              points={dreamPoints}
              onPointClick={handlePointClick}
              selectedPoint={selectedPoint}
              scale={0.5}
              vectorMultiplier={vectorMultiplier}
              focusPoint={focusPoint}
            />
          ) : (
            <PCValidationGame
              dreamPoints={dreamPoints}
              principalComponents={PRINCIPAL_COMPONENTS}
            />
          )}
        </div>

        <AnimatePresence>
          {activeView === 'galaxy' && isDreamListOpen && (
            <DreamListPanel
              points={dreamPoints}
              selectedPoint={selectedPoint}
              onDreamSelect={(point) => {
                handlePointClick(point);
              }}
              onClose={() => setIsDreamListOpen(false)}
              onFocusPoint={(point) => {
                setFocusPoint(point);
                setTimeout(() => setFocusPoint(null), 2000);
              }}
            />
          )}
        </AnimatePresence>
      </div>

      {activeView === 'galaxy' && (
        <MinimalPairViewer
          activeAxis={activeAxis}
          principalComponents={PRINCIPAL_COMPONENTS}
        />
      )}

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <AnimatePresence>
        {isAddDreamOpen && (
          <AddDreamForm
            onDreamAdded={handleDreamAdded}
            onClose={() => setIsAddDreamOpen(false)}
            existingPoints={dreamPoints}
          />
        )}
      </AnimatePresence>

      {isGeneratingLabel && (
        <div className="label-generating-overlay">
          <motion.div
            className="label-generating"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            Generating cluster label...
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default App;
