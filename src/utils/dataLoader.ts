import Papa from 'papaparse';
import { load } from 'npyjs';

export interface LoadedData {
  dreams: Array<{ id: number; text: string }>;
  coordinates: Float32Array | number[][];
}

export async function loadDreamData(): Promise<LoadedData> {
  try {
    // Load CSV data
    const csvResponse = await fetch('/dreams_cleaned.csv');
    const csvText = await csvResponse.text();
    
    const csvData = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    const dreams = csvData.data.map((row: any, index: number) => ({
      id: parseInt(row.Unnamed__0 || row['Unnamed: 0'] || index.toString()),
      text: row.dreams_text || row.dream_text || '',
    })).filter((d: any) => d.text);

    // Load NPY coordinates
    let coordinates: Float32Array | number[][];
    try {
      const npyResponse = await fetch('/rotated_scores.npy');
      const arrayBuffer = await npyResponse.arrayBuffer();
      const npArray = await load(arrayBuffer);
      coordinates = npArray.data as Float32Array;
    } catch (npyError) {
      // Fallback: try dream_vectors.npy
      try {
        const npyResponse = await fetch('/dream_vectors.npy');
        const arrayBuffer = await npyResponse.arrayBuffer();
        const npArray = await load(arrayBuffer);
        coordinates = npArray.data as Float32Array;
      } catch (fallbackError) {
        console.warn('Could not load NPY file, using mock data', fallbackError);
        coordinates = generateMockCoordinates(dreams.length);
      }
    }

    return { dreams, coordinates };
  } catch (error) {
    console.error('Error loading data:', error);
    return generateMockData();
  }
}

function generateMockCoordinates(count: number): number[][] {
  const coords: number[][] = [];
  for (let i = 0; i < count; i++) {
    // Generate 10 PC scores for each point
    const point: number[] = [];
    for (let j = 0; j < 10; j++) {
      point.push((Math.random() - 0.5) * 20);
    }
    coords.push(point);
  }
  return coords;
}

function generateMockData(): LoadedData {
  const mockDreams: Array<{ id: number; text: string }> = [];
  const mockCoords: number[][] = [];

  for (let i = 0; i < 100; i++) {
    mockDreams.push({
      id: i,
      text: `Mock dream ${i}: A dream about ${['peace', 'war', 'anxiety', 'joy', 'fear'][i % 5]} and ${['nature', 'urban', 'space', 'ocean', 'forest'][Math.floor(i / 5) % 5]}.`,
    });
    // Generate 10 PC scores for each point
    const point: number[] = [];
    for (let j = 0; j < 10; j++) {
      point.push((Math.random() - 0.5) * 20);
    }
    mockCoords.push(point);
  }

  return {
    dreams: mockDreams,
    coordinates: mockCoords,
  };
}

export function reshapeCoordinates(
  flatData: Float32Array | number[][],
  dimensions: number = 10
): number[][] {
  if (Array.isArray(flatData[0])) {
    return flatData as number[][];
  }

  const flat = flatData as Float32Array | number[];
  const pointCount = flat.length / dimensions;
  const reshaped: number[][] = [];

  for (let i = 0; i < pointCount; i++) {
    const point: number[] = [];
    for (let j = 0; j < dimensions; j++) {
      point.push(flat[i * dimensions + j] || 0);
    }
    reshaped.push(point);
  }

  return reshaped;
}

export function assignClusters(coordinates: number[][], numClusters: number = 5): number[] {
  // Simple k-means-like assignment based on distance from origin
  // In a real implementation, you'd use proper clustering
  return coordinates.map((coord) => {
    const distance = Math.sqrt(coord[0] ** 2 + coord[1] ** 2 + coord[2] ** 2);
    return Math.floor((distance / 10) % numClusters);
  });
}

