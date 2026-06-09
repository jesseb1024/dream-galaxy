import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { DreamPoint } from '../types';
import '../styles/GalaxyView.css';

interface GalaxyViewProps {
  points: DreamPoint[];
  onPointClick: (point: DreamPoint | null) => void;
  selectedPoint: DreamPoint | null;
  scale: number;
  vectorMultiplier: number;
  focusPoint?: DreamPoint | null;
}

const CLUSTER_COLORS = [
  '#00ffff', // Cyan
  '#ff00ff', // Magenta
  '#ffff00', // Yellow
  '#00ff00', // Green
  '#ff0080', // Pink
  '#0080ff', // Blue
  '#ff8000', // Orange
  '#8000ff', // Purple
];

function PointCloud({
  points,
  onPointClick,
  selectedPoint,
  scale,
  vectorMultiplier,
}: {
  points: DreamPoint[];
  onPointClick: (point: DreamPoint | null) => void;
  selectedPoint: DreamPoint | null;
  scale: number;
  vectorMultiplier: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const { camera, raycaster, size, gl } = useThree();

  // Find the index of the selected point
  const selectedIndex = useMemo(() => {
    if (!selectedPoint) return -1;
    return points.findIndex((p) => p.id === selectedPoint.id);
  }, [selectedPoint, points]);

  const prevSelectedIndexRef = useRef<number>(-1);

  const { geometry } = useMemo(() => {
    const positions = new Float32Array(points.length * 3);
    const colors = new Float32Array(points.length * 3);

    points.forEach((point, i) => {
      positions[i * 3] = point.coordinates.x * scale * vectorMultiplier;
      positions[i * 3 + 1] = point.coordinates.y * scale * vectorMultiplier;
      positions[i * 3 + 2] = point.coordinates.z * scale * vectorMultiplier;

      const color = new THREE.Color(CLUSTER_COLORS[point.cluster % CLUSTER_COLORS.length]);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    });

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    return { geometry: geom };
  }, [points, scale, vectorMultiplier]);

  // Reset previous selection's color when selection changes
  useEffect(() => {
    if (geometry && prevSelectedIndexRef.current >= 0 && prevSelectedIndexRef.current !== selectedIndex) {
      const colorAttribute = geometry.getAttribute('color') as THREE.BufferAttribute;
      if (colorAttribute && points[prevSelectedIndexRef.current]) {
        const point = points[prevSelectedIndexRef.current];
        const color = new THREE.Color(CLUSTER_COLORS[point.cluster % CLUSTER_COLORS.length]);
        colorAttribute.setXYZ(prevSelectedIndexRef.current, color.r, color.g, color.b);
        colorAttribute.needsUpdate = true;
      }
    }
    prevSelectedIndexRef.current = selectedIndex;
  }, [selectedIndex, geometry, points]);

  useFrame((state) => {
    // Pulse the selected point's color to yellow
    if (geometry && selectedIndex >= 0) {
      const colorAttribute = geometry.getAttribute('color') as THREE.BufferAttribute;
      if (colorAttribute) {
        // Calculate pulsing intensity (0.5 to 1.0)
        const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.25 + 0.75;
        
        // Update the selected point's color to pulsing yellow
        const yellow = new THREE.Color('#ffff00');
        yellow.multiplyScalar(pulse);
        
        colorAttribute.setXYZ(selectedIndex, yellow.r, yellow.g, yellow.b);
        colorAttribute.needsUpdate = true;
      }
    }
  });

  const handleClick = (event: any) => {
    event.stopPropagation();
    
    if (!pointsRef.current || !geometry) return;
    
    // Get the canvas element and its bounding rect
    const canvas = gl.domElement;
    const rect = canvas.getBoundingClientRect();
    
    // Calculate mouse position in normalized device coordinates
    const mouse = new THREE.Vector2();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Update raycaster with camera and mouse position
    raycaster.setFromCamera(mouse, camera);
    
    // Set a threshold for point selection (larger value = easier to click)
    raycaster.params.Points = { threshold: 0.2 };
    
    const intersects = raycaster.intersectObject(pointsRef.current);
    
    if (intersects.length > 0 && intersects[0].index !== undefined) {
      const index = intersects[0].index;
      if (index >= 0 && index < points.length) {
        onPointClick(points[index]);
      }
    } else {
      // Only clear selection if clicking on empty space, not if clicking on a UI element
      if (event.target === canvas) {
        onPointClick(null);
      }
    }
  };


  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      onClick={handleClick}
      onPointerMissed={(e) => {
        // Only clear if clicking on the canvas itself
        if (e.target === gl.domElement) {
          onPointClick(null);
        }
      }}
    >
      <pointsMaterial
        vertexColors
        size={0.15}
        sizeAttenuation={true}
        transparent
        opacity={0.9}
      />
    </points>
  );
}

function CameraController({
  focusPoint,
  scale,
  vectorMultiplier,
}: {
  focusPoint?: DreamPoint | null;
  scale: number;
  vectorMultiplier: number;
}) {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const prevFocusRef = useRef<DreamPoint | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (focusPoint && focusPoint !== prevFocusRef.current && controlsRef.current) {
      // Cancel any ongoing animation
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      const targetPosition = new THREE.Vector3(
        focusPoint.coordinates.x * scale * vectorMultiplier,
        focusPoint.coordinates.y * scale * vectorMultiplier,
        focusPoint.coordinates.z * scale * vectorMultiplier
      );

      // Calculate a good camera position (offset from the point)
      const distance = 50;
      const cameraOffset = new THREE.Vector3(
        targetPosition.x + distance,
        targetPosition.y + distance,
        targetPosition.z + distance
      );

      // Animate camera to the new position
      const startPosition = camera.position.clone();
      const startTarget = controlsRef.current.target.clone();
      const duration = 1500; // 1.5 seconds
      const startTime = Date.now();

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function (ease-in-out)
        const eased = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        camera.position.lerpVectors(startPosition, cameraOffset, eased);
        controlsRef.current.target.lerpVectors(startTarget, targetPosition, eased);
        controlsRef.current.update();

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(animate);
        } else {
          animationFrameRef.current = null;
          // Reset focus point after animation completes so button can be clicked again
          setTimeout(() => {
            prevFocusRef.current = null;
          }, 100);
        }
      };

      animate();
      prevFocusRef.current = focusPoint;
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [focusPoint, scale, vectorMultiplier, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      minDistance={5}
      maxDistance={1000}
      enablePan={true}
      enableZoom={true}
      enableRotate={true}
    />
  );
}

export function GalaxyView(props: GalaxyViewProps) {
  return (
    <div className="galaxy-view">
      <Canvas
        camera={{ position: [0, 0, 150], fov: 75 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.5} />
        <pointLight position={[100, 100, 100]} />
        <PointCloud {...props} />
        <CameraController
          focusPoint={props.focusPoint}
          scale={props.scale}
          vectorMultiplier={props.vectorMultiplier}
        />
        <gridHelper args={[500, 50, '#444444', '#222222']} />
        <axesHelper args={[100]} />
      </Canvas>
    </div>
  );
}

