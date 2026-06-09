
# Dream Semantic Galaxy

A high-end, dark-themed React application for visualizing and analyzing dream data through a 3D semantic galaxy interface. This researcher dashboard enables interactive exploration of dream embeddings, Principal Component Analysis (PCA), and semantic clustering.

## Overview

The Dream Semantic Galaxy visualizes dream data as points in a 3D space, where:
- **Distance represents semantic similarity** - Dreams with similar meanings cluster together
- **Principal Components (PCs)** represent semantic dimensions (e.g., "Peace vs Chaos", "Anxiety vs Security")
- **Color-coding** groups dreams by cluster similarity
- **Interactive exploration** allows researchers to navigate and analyze dream patterns

## Features

### 🎨 3D Visualization
- **30,000+ data points** rendered using Three.js and React Three Fiber
- **Smooth performance** with optimized point cloud rendering
- **Interactive camera controls** - zoom, pan, rotate to explore the galaxy
- **Dynamic axis mapping** - switch between 10 Principal Components for X, Y, Z axes
- **Color-coded clusters** - 8 distinct cluster colors for visual grouping
- **Point highlighting** - Selected points pulse yellow for easy identification

### 🎛️ Axis Control
- **Principal Component selector** - Choose which PC maps to each axis (X, Y, Z)
- **Dynamic coordinate updates** - Graph updates instantly when axes change
- **10 semantic dimensions** available:
  1. Peace vs Chaos
  2. Joy vs Sadness
  3. Anxiety vs Security
  4. War vs Peace
  5. Work vs Leisure
  6. Primal vs Civilized
  7. Light vs Darkness
  8. Movement vs Stillness
  9. Connection vs Isolation
  10. Transformation vs Stability

### 📊 Data Management
- **Vector multiplier slider** - Adjust spacing between points (0.1x to 50x)
- **Static positioning** - Points maintain their semantic positions (no rotation)
- **Real-time updates** - Changes apply instantly to visualization

### 📋 Dream List Panel
- **Searchable dream database** - Filter by text, ID, or cluster
- **Pagination** - Browse through thousands of dreams (50 per page)
- **Tabbed interface**:
  - **Dream List Tab**: Browse and search all dreams
  - **Inspector Tab**: View detailed information about selected dream
- **Click to select** - Click any dream to highlight its point in the 3D graph
- **Focus button** - "Take me to the cube" smoothly animates camera to selected point

### 🔍 Dream Inspector
- **Full dream text display** - Read complete dream narratives
- **Metadata display**:
  - Dream ID
  - Cluster assignment
  - 3D coordinates (based on current axis selection)
  - **All 10 Principal Component scores** - See the full semantic profile
- **Camera focus** - Jump to any dream's location in the 3D space

### 🤖 OpenAI Integration
- **Fine-tuned model support** - Uses your custom GPT-4o-mini fine-tuned model
- **Cluster labeling** - Automatically generates semantic labels for dream clusters
- **Secure API key storage** - Keys stored locally in browser (never shared)
- **Settings panel** - Easy API key management

### ➕ Add New Dreams
- **Dream classification** - Enter new dreams and classify them automatically
- **Embedding generation** - Uses OpenAI embeddings API
- **Automatic clustering** - New dreams are assigned to appropriate clusters
- **Instant visualization** - New dreams appear on the graph immediately

### 📈 Minimal Pairs Viewer
- **Semantic validation** - View minimal pairs for the active Principal Component
- **Clear contrasts** - See positive/negative word pairs that define each axis
- **Score display** - Quantitative measures of semantic separation
- **Dynamic updates** - Changes based on selected X-axis PC

### 🎯 PC Validation Game
- **Odd-one-out benchmark** - Test whether PCA pole labels match human judgment
- **Triplet rounds** - Each round shows 3 dreams: 2 from the same pole, 1 from the opposite pole on a chosen PC dimension
- **Difficulty tiers**:
  - **Easy** - Dreams are far apart on the PC axis (high magnitude, large separation)
  - **Medium** - Moderate score magnitudes and separation
  - **Hard** - Dreams are closer together, making the odd one harder to spot
- **Pole convention** - Positive score (≥ 0) maps to the first pole in the label (e.g. "Peace" in "Peace vs Chaos"); negative maps to the second pole. PCA sign is arbitrary — interpret exported results accordingly.
- **Analytics** - Every answer is logged to browser localStorage with response time, PC scores, triplet spread, and odd separation
- **Export** - Download results as CSV or JSON for analysis in spreadsheets, R, or Python
- **Access** - Click the 🎯 button in the header to switch from Galaxy view to Validation mode

#### Export CSV Columns
| Column | Description |
|--------|-------------|
| `pcId` / `pcLabel` | Which Principal Component was tested |
| `difficulty` | easy, medium, or hard |
| `dreamId1-3` / `score1-3` | The three dreams and their PC scores |
| `majorityPole` | Which pole the two matching dreams belong to |
| `oddPosition` | Index (0-2) of the correct odd dream |
| `userChoice` | Index the player selected |
| `correct` | Whether the player was right |
| `responseTimeMs` | Time to answer |
| `tripletSpread` | max(scores) - min(scores) — how spread out the triplet is |
| `oddSeparation` | Min distance from odd score to nearest majority score |

#### Analysis Ideas
- **Accuracy by PC** — Which dimensions do humans disagree with most? Flag weak or mislabeled PCs.
- **Accuracy vs tripletSpread** — Validate that harder (closer) triplets produce lower accuracy.
- **Pole bias** — Are errors systematic on one pole? May indicate sign or label inversion.

### 🎨 Design
- **Cyberpunk dark theme** - Modern, scientific aesthetic
- **Cyan/magenta color scheme** - High contrast for visibility
- **Smooth animations** - Framer Motion powered transitions
- **Responsive layout** - Optimized for research workflows

## Technical Architecture

### Tech Stack
- **React 19** with TypeScript
- **Vite** - Fast build tool and dev server
- **Three.js** - 3D graphics library
- **React Three Fiber** - React renderer for Three.js
- **React Three Drei** - Helpful abstractions for Three.js
- **Framer Motion** - Animation library
- **PapaParse** - CSV parsing
- **npyjs** - NumPy array loading

### Project Structure

```
dream-galaxy/
├── src/
│   ├── components/
│   │   ├── GalaxyView.tsx          # Main 3D visualization
│   │   ├── AxisController.tsx      # PC axis selection sidebar
│   │   ├── DreamListPanel.tsx      # Dream list and inspector
│   │   ├── MinimalPairViewer.tsx   # Semantic pairs display
│   │   ├── SettingsPanel.tsx       # OpenAI API settings
│   │   └── AddDreamForm.tsx        # Form to add new dreams
│   ├── utils/
│   │   ├── dataLoader.ts           # CSV/NPY file loading
│   │   └── openai.ts               # OpenAI API integration
│   ├── styles/                     # Component-specific CSS
│   ├── types.ts                    # TypeScript type definitions
│   ├── App.tsx                     # Main application component
│   └── main.tsx                    # Application entry point
├── public/
│   ├── dreams_cleaned.csv          # Dream text data
│   └── rotated_scores.npy          # PCA coordinates (10D)
└── package.json
```

### Data Flow

1. **Data Loading** (`dataLoader.ts`):
   - Loads CSV file with dream texts
   - Loads NPY file with 10-dimensional PCA scores
   - Reshapes data: `[dream_index][pc_0_to_9]`
   - Assigns clusters based on distance from origin
   - Falls back to mock data if files are missing

2. **Coordinate Mapping**:
   - User selects which PC to use for X, Y, Z axes
   - Current view: `x = pcScores[selectedX - 1]`, etc.
   - Coordinates update dynamically when axes change
   - Vector multiplier scales all coordinates for spacing control

3. **Visualization** (`GalaxyView.tsx`):
   - Creates point cloud from coordinates
   - Maps clusters to colors
   - Handles click detection via raycasting
   - Highlights selected point (yellow pulsing)

4. **State Management** (`App.tsx`):
   - `dreamPoints`: Array of all dream data with coordinates
   - `fullCoordinates`: Original 10D PC scores for all dreams
   - `selectedPoint`: Currently selected dream
   - `selectedX/Y/Z`: Which PCs are mapped to axes
   - `vectorMultiplier`: Spacing control value

### Key Algorithms

#### Principal Component Analysis (PCA)
- Dreams are embedded in a 10-dimensional space
- Each dimension represents a semantic axis
- Axes are orthogonal (independent semantic dimensions)
- Coordinates in this space indicate semantic position

#### Clustering
- Simple distance-based clustering from origin
- 8 clusters total (color-coded)
- Clusters represent semantic neighborhoods
- Can be improved with k-means or other algorithms

#### Camera Animation
- Smooth interpolation to selected point
- Maintains view angle while moving
- OrbitControls integration for user control
- 1.5-second animation duration

## Installation

### Prerequisites
- Node.js 20.19+ or 22.12+
- npm or yarn

### Setup

1. **Install dependencies**:
```bash
cd dream-galaxy
npm install
```

2. **Add data files** (if not already present):
   - Place `dreams_cleaned.csv` in `public/` directory
   - Place `rotated_scores.npy` in `public/` directory
   - If files are missing, the app will use mock data

3. **Start development server**:
```bash
npm run dev
```

4. **Build for production**:
```bash
npm run build
```

## Usage Guide

### Initial Setup

1. **Add OpenAI API Key**:
   - Click the ⚙️ settings button in the header
   - Enter your OpenAI API key (starts with `sk-`)
   - Enter your fine-tuned model ID (default: `ft:gpt-4o-mini-2024-07-18:jesstech:dreamanalysis:CvhCGOnQ`)
   - Click "Save"

### Exploring the Galaxy

1. **View the 3D Galaxy**:
   - The main view shows all dreams as colored points
   - Use mouse to rotate, scroll to zoom, drag to pan

2. **Change Axis Mapping**:
   - Use the left sidebar dropdowns
   - Select which Principal Component maps to X, Y, Z axes
   - Graph updates automatically

3. **Adjust Spacing**:
   - Use the "Vector Multiplier" slider
   - Increase for more spacing, decrease for tighter clusters

4. **Select a Dream**:
   - Click any point in the 3D view, OR
   - Open Dream List (📋 button) and click a dream
   - Selected point pulses yellow

5. **View Dream Details**:
   - Dream List panel opens on the right
   - Inspector tab shows:
     - Full dream text
     - ID, Cluster, Coordinates
     - All 10 PC scores
   - Click "Take me to the cube" to focus camera

6. **Search Dreams**:
   - Open Dream List panel
   - Use search box to filter by text, ID, or cluster
   - Navigate pages with Prev/Next buttons

7. **Add New Dreams**:
   - Click ➕ button in header
   - Enter dream text
   - Click "Add Dream"
   - Dream is classified and added to graph automatically

8. **View Minimal Pairs**:
   - Bottom panel shows semantic pairs for current X-axis PC
   - Helps validate semantic dimensions
   - Updates automatically when axis changes

### Understanding the Visualization

- **Color = Cluster**: Each color represents a semantic cluster
- **Position = Meaning**: X, Y, Z position represents semantic position along selected PCs
- **Distance = Similarity**: Closer points = more semantically similar dreams
- **Axes = Dimensions**: Each axis represents a different semantic dimension

## Data Format

### Input Files

#### `dreams_cleaned.csv`
CSV file with dream texts:
```csv
Unnamed: 0,dreams_text
0,"Dream text here..."
1,"Another dream..."
```

Required columns:
- `Unnamed: 0` or `dreams_text` - Dream ID
- `dreams_text` - Full dream narrative text

#### `rotated_scores.npy`
NumPy array file containing 10-dimensional PCA scores:
- Shape: `(num_dreams, 10)`
- Each row: `[pc_0, pc_1, pc_2, ..., pc_9]`
- Float32 or Float64 format

### Data Processing

1. **CSV Parsing**: PapaParse loads and parses dream texts
2. **NPY Loading**: npyjs loads NumPy array into JavaScript
3. **Reshaping**: Converts flat array to 2D if needed
4. **Index Matching**: Dreams and coordinates matched by array index

## Configuration

### Default Settings
- **Vector Multiplier**: 10x (adjustable 0.1x - 50x)
- **Initial Axes**: PC 1 (X), PC 2 (Y), PC 3 (Z)
- **Clusters**: 8 color-coded groups
- **Fine-tuned Model**: `ft:gpt-4o-mini-2024-07-18:jesstech:dreamanalysis:CvhCGOnQ`

### Customization

To change default Principal Component labels, edit `src/App.tsx`:
```typescript
const PRINCIPAL_COMPONENTS: PrincipalComponent[] = [
  { id: 1, label: 'Peace vs Chaos' },
  { id: 2, label: 'Joy vs Sadness' },
  // ... modify labels as needed
];
```

To change default fine-tuned model, edit `src/utils/openai.ts`:
```typescript
const DEFAULT_FINE_TUNED_MODEL = 'your-model-id-here';
```

## Performance Considerations

### Optimization Strategies
- **Point cloud rendering**: Uses Three.js BufferGeometry for efficient rendering
- **Memoization**: Coordinates and colors memoized to prevent recalculation
- **Lazy loading**: Data loaded only when needed
- **Debounced updates**: State updates batched to prevent excessive re-renders

### Limitations
- Large datasets (30k+ points) render well but may slow on low-end devices
- NPY file size: ~115MB requires good network connection
- OpenAI API calls: Rate limits apply for cluster labeling

## Troubleshooting

### PC Scores Not Showing
- Check browser console for data loading errors
- Verify `rotated_scores.npy` is in `public/` directory
- Ensure NPY file has shape `(num_dreams, 10)`
- Check that dreams and coordinates arrays match in length

### Points Not Visible
- Increase vector multiplier (may be too close together)
- Check zoom level (may be too zoomed in/out)
- Verify coordinates are valid numbers

### OpenAI API Errors
- Verify API key is correct in settings
- Check fine-tuned model ID is valid
- Ensure API key has sufficient credits
- Check network connection

### Performance Issues
- Reduce number of displayed points (modify data loading)
- Lower vector multiplier
- Disable point rotation (already disabled)
- Use production build (`npm run build`)

## Future Enhancements

Potential improvements:
- [ ] Export selected dreams to CSV
- [ ] Save visualization state (axis selection, zoom level)
- [ ] Advanced clustering algorithms (k-means, DBSCAN)
- [ ] Multi-select dreams for comparison
- [ ] Timeline/date-based filtering
- [x] PC validation game with exportable analytics
- [ ] Extended statistical analysis panel
- [ ] Export high-resolution screenshots
- [ ] VR/AR mode support
- [ ] Real-time collaboration
- [ ] Custom color schemes

## Development

### Project Commands
```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

### Key Dependencies
- `three@^0.182.0` - 3D graphics
- `@react-three/fiber@^9.5.0` - React Three.js integration
- `@react-three/drei@^10.7.7` - Three.js helpers
- `framer-motion@^12.24.11` - Animations
- `npyjs@^1.0.4` - NumPy file support
- `papaparse@^5.5.3` - CSV parsing

## License

Private project - All rights reserved

## Credits

Built for semantic analysis of dream narratives using Principal Component Analysis and interactive 3D visualization.
```

