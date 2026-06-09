import { motion } from 'framer-motion';
import '../styles/AxisController.css';

interface PrincipalComponent {
  id: number;
  label: string;
}

interface AxisControllerProps {
  selectedX: number;
  selectedY: number;
  selectedZ: number;
  onAxisChange: (axis: 'x' | 'y' | 'z', pc: number) => void;
  principalComponents: PrincipalComponent[];
  vectorMultiplier: number;
  onVectorMultiplierChange: (value: number) => void;
}

export function AxisController({
  selectedX,
  selectedY,
  selectedZ,
  onAxisChange,
  principalComponents,
  vectorMultiplier,
  onVectorMultiplierChange,
}: AxisControllerProps) {
  return (
    <motion.div
      className="axis-controller"
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      transition={{ type: 'spring', stiffness: 100 }}
    >
      <h3 className="controller-title">Principal Components</h3>
      
      <div className="axis-group">
        <div className="axis-selector">
          <label>X Axis</label>
          <select
            value={selectedX}
            onChange={(e) => onAxisChange('x', parseInt(e.target.value))}
            className="cyber-select"
          >
            {principalComponents.map((pc) => (
              <option key={pc.id} value={pc.id}>
                PC {pc.id}: {pc.label}
              </option>
            ))}
          </select>
        </div>

        <div className="axis-selector">
          <label>Y Axis</label>
          <select
            value={selectedY}
            onChange={(e) => onAxisChange('y', parseInt(e.target.value))}
            className="cyber-select"
          >
            {principalComponents.map((pc) => (
              <option key={pc.id} value={pc.id}>
                PC {pc.id}: {pc.label}
              </option>
            ))}
          </select>
        </div>

        <div className="axis-selector">
          <label>Z Axis</label>
          <select
            value={selectedZ}
            onChange={(e) => onAxisChange('z', parseInt(e.target.value))}
            className="cyber-select"
          >
            {principalComponents.map((pc) => (
              <option key={pc.id} value={pc.id}>
                PC {pc.id}: {pc.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="axis-group" style={{ marginTop: '30px', borderTop: '1px solid #00ffff33', paddingTop: '20px' }}>
        <div className="axis-selector">
          <label htmlFor="vector-multiplier">
            Vector Multiplier: {vectorMultiplier.toFixed(1)}x
          </label>
          <input
            id="vector-multiplier"
            type="range"
            min="0.1"
            max="50"
            step="0.1"
            value={vectorMultiplier}
            onChange={(e) => onVectorMultiplierChange(parseFloat(e.target.value))}
            className="cyber-slider"
          />
          <p className="help-text" style={{ marginTop: '8px', fontSize: '11px', color: '#00ffff88' }}>
            Adjust spacing between points. Higher values = more spacing.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

