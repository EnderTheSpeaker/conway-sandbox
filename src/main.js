import './styles/main.css'
import { createAppShell } from './app/createAppShell.js'
import { Camera } from './camera/Camera.js'
import { ExportManager } from './export/ExportManager.js'
import { HistoryManager } from './history/HistoryManager.js'
import { InputManager } from './input/InputManager.js'
import {
  BUILT_IN_PATTERNS,
  cropPattern,
  transformPattern,
  validatePattern,
} from './patterns/PatternLibrary.js'
import { PatternStorage } from './patterns/PatternStorage.js'
import { EXTRA_PATTERNS } from './patterns/ExpandedPatterns.js'
import { RLECodec } from './patterns/RLECodec.js'
import { RandomGenerator } from './random/RandomGenerator.js'
import { RecordingManager } from './recording/RecordingManager.js'
import { CanvasRenderer } from './rendering/CanvasRenderer.js'
import { ShareCodec } from './sharing/ShareCodec.js'
import { LifeEngine } from './simulation/LifeEngine.js'
import { StorageManager } from './storage/StorageManager.js'
import { StatisticsManager } from './statistics/StatisticsManager.js'
import { cellsToGrid, framePayload, setupPayload } from './utils/serialization.js'
import { LifeGrid } from './simulation/LifeGrid.js'
import { PROJECT_INFO } from './utils/projectInfo.js'
import { registerPwa } from './pwa/registerPwa.js'

const root = document.querySelector('#app')

if (!root) {
  throw new Error('The application root element was not found.')
}

const { shell, elements } = createAppShell(PROJECT_INFO)
root.append(shell)

let engine = new LifeEngine(new LifeGrid(80, 50))
let startingGrid = engine.grid.clone()
let tool = 'paint'
let playing = false
let tickRate = 5
let timer = null
let editGestureStart = null
let previewBackup = null
let lastEditKey = null
let hoverCell = null
let selectedPattern = null
let libraryPattern = null
let editorTool = 'paint'
let editorPattern = {
  id: '',
  version: 1,
  builtIn: false,
  name: 'Custom Pattern',
  description: '',
  category: 'custom',
  width: 12,
  height: 12,
  cells: [],
}

const camera = new Camera()
const renderer = new CanvasRenderer(elements.canvas, camera)
const history = new HistoryManager(250)
const randomGenerator = new RandomGenerator()
const patternStorage = new PatternStorage()
const rleCodec = new RLECodec()
const storage = new StorageManager()
const statistics = new StatisticsManager(600)
const recorder = new RecordingManager()
const codec = new ShareCodec()
const exporter = new ExportManager()
let activeRecording = null

function snapshot() {
  return {
    grid: engine.grid.clone(),
    generation: engine.generation,
    births: Number(elements.stats.births.textContent) || 0,
    deaths: Number(elements.stats.deaths.textContent) || 0,
  }
}

history.clearAll(snapshot())
statistics.reset(engine.grid, engine.generation)

function applySnapshot(saved) {
  if (!saved) {
    return
  }

  engine.grid = saved.grid.clone()
  engine.generation = saved.generation
  refresh({
    births: saved.births,
    deaths: saved.deaths,
  })
}

function currentPatterns() {
  return [...BUILT_IN_PATTERNS, ...EXTRA_PATTERNS, ...patternStorage.load()]
}

const FAVORITES_KEY = 'conway-sandbox.pattern-favorites.v1'
const RECENTS_KEY = 'conway-sandbox.pattern-recents.v1'

function loadStringList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function saveStringList(key, values) {
  localStorage.setItem(key, JSON.stringify(values))
}

function markPatternRecent(id) {
  const recents = loadStringList(RECENTS_KEY).filter((item) => item !== id)
  recents.unshift(id)
  saveStringList(RECENTS_KEY, recents.slice(0, 12))
}

function togglePatternFavorite(id) {
  const favorites = loadStringList(FAVORITES_KEY)
  const next = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id]
  saveStringList(FAVORITES_KEY, next)
  renderPatternLibrary()
}

function updateHistoryControls() {
  elements.undoButton.disabled = !history.canUndo()
  elements.redoButton.disabled = !history.canRedo()
  elements.backButton.disabled = history.timelineIndex <= 0
  elements.timelineInput.max = String(Math.max(0, history.length - 1))
  elements.timelineInput.value = String(Math.max(0, history.timelineIndex))
  elements.stats.history.textContent = String(history.length)
}

function drawLineChart(canvas, series, keys) {
  const rectangle = canvas.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.max(1, Math.round(rectangle.width * ratio))
  canvas.height = Math.max(1, Math.round(rectangle.height * ratio))
  const context = canvas.getContext('2d')
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  const width = rectangle.width
  const height = rectangle.height
  context.clearRect(0, 0, width, height)
  context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border')
  context.strokeRect(0.5, 0.5, width - 1, height - 1)
  if (series.length < 2) return
  const maximum = Math.max(1, ...series.flatMap((point) => keys.map((key) => point[key] || 0)))
  keys.forEach((key, keyIndex) => {
    context.beginPath()
    context.strokeStyle = keyIndex === 0 ? '#70e1b2' : '#f2a65a'
    series.forEach((point, index) => {
      const x = (index / Math.max(1, series.length - 1)) * (width - 12) + 6
      const y = height - 6 - ((point[key] || 0) / maximum) * (height - 12)
      if (index === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    })
    context.stroke()
  })
}

let lastChartDraw = 0

function updateCharts(force = false) {
  const now = performance.now()

  if (!force && playing && now - lastChartDraw < 200) {
    return
  }

  lastChartDraw = now
  const points = statistics.summary().points
  drawLineChart(elements.populationChart, points, ['population'])
  drawLineChart(elements.changeChart, points, ['births', 'deaths'])
}

function updateStats(result = null) {
  const living = engine.grid.countAlive()
  const total = engine.grid.width * engine.grid.height
  const density = total === 0 ? 0 : (living / total) * 100

  elements.stats.generation.textContent = String(engine.generation)
  elements.stats.living.textContent = String(living)
  elements.stats.births.textContent = String(result?.births ?? 0)
  elements.stats.deaths.textContent = String(result?.deaths ?? 0)
  elements.stats.density.textContent = `${density.toFixed(1)}%`
  elements.stats.speed.textContent = `${tickRate} / sec`
  elements.stats.pattern.textContent = selectedPattern?.name ?? 'None'
  const statisticsSummary = statistics.summary()
  elements.stats.peak.textContent = `${statisticsSummary.peak} at gen ${statisticsSummary.peakGeneration}`
  elements.stats.worldStatus.textContent = statisticsSummary.status
  elements.generationStatus.textContent = `Generation ${engine.generation}`
  elements.stateStatus.textContent = playing ? 'Running' : 'Paused'
  updateHistoryControls()
  updateCharts(!playing)
}

function render() {
  renderer.draw(
    engine.grid,
    tool === 'pattern' && selectedPattern && hoverCell
      ? { pattern: selectedPattern, cell: hoverCell }
      : null,
  )
}

function refresh(result = null) {
  updateStats(result)
  render()
}

function fitBoard() {
  const rectangle = elements.canvas.getBoundingClientRect()
  camera.fit(rectangle.width, rectangle.height, engine.grid.width, engine.grid.height)
  render()
}

function setTool(nextTool) {
  if (nextTool === 'pattern' && !selectedPattern) {
    openPatternLibrary()
    return
  }

  tool = nextTool

  for (const [name, button] of elements.toolButtons.entries()) {
    button.classList.toggle('is-active', name === tool)
  }

  elements.mobilePaintButton.classList.toggle('is-active', tool === 'paint')
  elements.mobilePanButton.classList.toggle('is-active', tool === 'pan')
  render()
}

function cycleTheme() {
  const current = document.documentElement.dataset.theme || 'dark'
  const next = current === 'dark' ? 'light' : current === 'light' ? 'system' : 'dark'
  document.documentElement.dataset.theme = next
  localStorage.setItem('conway-sandbox.theme', next)
  elements.themeButton.textContent = `Theme: ${next}`
  render()
}

function openStorageManager() {
  const usage = storage.usage()
  elements.storageSummary.innerHTML = `<strong>${(usage.bytes / 1024).toFixed(1)} KB used</strong><span>${storage.load('setups').length} setups</span><span>${storage.load('recordings').length} recordings</span><span>${patternStorage.load().length} custom patterns</span>`
  elements.storageDialog.showModal()
}

function isTypingTarget(target) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
}

function handleKeyboard(event) {
  if (isTypingTarget(event.target)) return

  if (event.key === ' ') {
    event.preventDefault()
    setPlaying(!playing)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    back()
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    undo()
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
    event.preventDefault()
    redo()
  } else if (event.key.toLowerCase() === 'p') {
    setTool('paint')
  } else if (event.key.toLowerCase() === 'e') {
    setTool('erase')
  } else if (event.key.toLowerCase() === 't') {
    setTool('toggle')
  } else if (event.key.toLowerCase() === 'h') {
    setTool('pan')
  } else if (event.key.toLowerCase() === 'f') {
    fitBoard()
  } else if (event.key === '?') {
    elements.helpDialog.showModal()
  }
}

function exportSelectedPatternRle() {
  if (!libraryPattern) {
    return
  }

  const text = rleCodec.encode(libraryPattern)
  const blob = new Blob([text], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${libraryPattern.name.replaceAll(' ', '-')}.rle`
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function importRleFile(file) {
  try {
    const pattern = rleCodec.decode(await file.text(), {
      id: `rle-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      name: file.name.replace(/\.rle$/i, '') || 'Imported RLE',
    })
    patternStorage.upsert(pattern)
    renderPatternLibrary()
    chooseLibraryPattern(pattern)
  } catch (error) {
    window.alert(`Could not import RLE: ${error.message}`)
  } finally {
    elements.rleImportInput.value = ''
  }
}

function placePattern(x, y) {
  if (!selectedPattern) {
    return
  }

  for (const [offsetX, offsetY] of selectedPattern.cells) {
    const cellX = x + offsetX
    const cellY = y + offsetY

    if (engine.wraparound) {
      engine.grid.set(
        (cellX + engine.grid.width) % engine.grid.width,
        (cellY + engine.grid.height) % engine.grid.height,
        true,
      )
    } else {
      engine.grid.set(cellX, cellY, true)
    }
  }
}

function editCell(x, y, activeTool) {
  if (activeTool !== 'pattern' && !engine.grid.inBounds(x, y)) {
    return
  }

  const key = `${x}:${y}:${activeTool}`

  if (key === lastEditKey && activeTool === 'toggle') {
    return
  }

  if (activeTool === 'paint') {
    engine.grid.set(x, y, true)
  } else if (activeTool === 'erase') {
    engine.grid.set(x, y, false)
  } else if (activeTool === 'toggle') {
    engine.grid.toggle(x, y)
  } else if (activeTool === 'pattern') {
    const exceeds =
      selectedPattern &&
      !engine.wraparound &&
      selectedPattern.cells.some(
        ([offsetX, offsetY]) => !engine.grid.inBounds(x + offsetX, y + offsetY),
      )
    if (
      exceeds &&
      !window.confirm(
        'Part of this pattern is outside the board and will be clipped. Place it anyway?',
      )
    ) {
      return
    }
    placePattern(x, y)
  } else {
    return
  }

  lastEditKey = key
  engine.generation = 0
  refresh()
}

function beginEditGesture() {
  setPlaying(false)
  editGestureStart = snapshot()
}

function endEditGesture() {
  lastEditKey = null

  if (!editGestureStart) {
    return
  }

  const after = snapshot()

  if (history.recordEdit(editGestureStart, after)) {
    startingGrid = engine.grid.clone()
  }

  editGestureStart = null
  updateHistoryControls()
}

function step() {
  setPlaying(false, false)
  const forward = history.stepForward()

  if (forward) {
    applySnapshot(forward)
    return
  }

  const result = engine.step()
  history.pushGeneration(snapshot())
  recorder.capture(framePayload(engine.grid, engine.generation, result.births, result.deaths))
  statistics.record(engine.grid, engine.generation, result.births, result.deaths)
  refresh(result)
}

function back() {
  setPlaying(false)
  applySnapshot(history.stepBackward())
}

function stopTimer() {
  if (timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
}

function startTimer() {
  stopTimer()
  timer = window.setInterval(() => {
    const result = engine.step()
    history.pushGeneration(snapshot())
    recorder.capture(framePayload(engine.grid, engine.generation, result.births, result.deaths))
    statistics.record(engine.grid, engine.generation, result.births, result.deaths)
    refresh(result)
  }, 1000 / tickRate)
}

function setPlaying(nextPlaying, update = true) {
  playing = nextPlaying

  if (playing) {
    startTimer()
  } else {
    stopTimer()
  }

  elements.playButton.textContent = playing ? 'Pause' : 'Play'
  elements.mobilePlayButton.textContent = playing ? 'Pause' : 'Play'

  if (update) {
    updateStats()
  }
}

function performWholeBoardEdit(action) {
  setPlaying(false)
  const before = snapshot()
  action()
  engine.generation = 0
  statistics.reset(engine.grid, 0)
  const after = snapshot()
  history.recordEdit(before, after)
  startingGrid = engine.grid.clone()
  refresh()
}

function resizeBoard() {
  try {
    performWholeBoardEdit(() => {
      engine.grid = engine.grid.resize(
        Number(elements.widthInput.value),
        Number(elements.heightInput.value),
      )
    })
    fitBoard()
  } catch (error) {
    window.alert(error.message)
  }
}

function clearBoard() {
  performWholeBoardEdit(() => engine.grid.clear())
}

function newBoard() {
  setPlaying(false)

  try {
    engine = new LifeEngine(
      new LifeGrid(Number(elements.widthInput.value), Number(elements.heightInput.value)),
      elements.wrapInput.checked,
    )
    startingGrid = engine.grid.clone()
    history.clearAll(snapshot())
    statistics.reset(engine.grid, engine.generation)
    fitBoard()
    refresh()
  } catch (error) {
    window.alert(error.message)
  }
}

function resetBoard() {
  setPlaying(false)
  const before = snapshot()
  engine.reset(startingGrid)
  statistics.reset(engine.grid, engine.generation)
  history.recordEdit(before, snapshot())
  refresh()
}

function undo() {
  setPlaying(false)
  applySnapshot(history.undoEdit(snapshot()))
}

function redo() {
  setPlaying(false)
  applySnapshot(history.redoEdit(snapshot()))
}

function randomSettings() {
  return {
    countMode: elements.randomInputs.countMode.value,
    amount: Number(elements.randomInputs.amount.value),
    seed: elements.randomInputs.seed.value,
    distribution: elements.randomInputs.distribution.value,
    proximity: Number(elements.randomInputs.proximity.value),
    clusterCount: Number(elements.randomInputs.clusterCount.value),
    clusterRadius: Number(elements.randomInputs.clusterRadius.value),
    symmetry: elements.randomInputs.symmetry.value,
  }
}

function previewRandom() {
  if (!previewBackup) {
    previewBackup = snapshot()
  }

  engine.grid = randomGenerator.generate(engine.grid.width, engine.grid.height, randomSettings())
  engine.generation = 0
  refresh()
}

function openRandomDialog() {
  setPlaying(false)
  previewBackup = snapshot()
  elements.randomDialog.showModal()
}

function cancelRandom() {
  applySnapshot(previewBackup)
  previewBackup = null
  elements.randomDialog.close()
}

function acceptRandom() {
  if (!previewBackup) {
    previewBackup = snapshot()
  }

  if (engine.grid.equals(previewBackup.grid)) {
    previewRandom()
  }

  history.recordEdit(previewBackup, snapshot())
  startingGrid = engine.grid.clone()
  previewBackup = null
  elements.randomDialog.close()
  refresh()
}

function regenerateSeed() {
  elements.randomInputs.seed.value = `${Date.now()}-${Math.floor(Math.random() * 100000)}`
  previewRandom()
}

function renderMiniPattern(container, pattern) {
  container.innerHTML = ''
  container.style.setProperty('--pattern-width', pattern.width)
  container.style.setProperty('--pattern-height', pattern.height)

  const alive = new Set(pattern.cells.map(([x, y]) => `${x}:${y}`))

  for (let y = 0; y < pattern.height; y += 1) {
    for (let x = 0; x < pattern.width; x += 1) {
      const cell = document.createElement('span')
      cell.className = alive.has(`${x}:${y}`) ? 'mini-cell is-alive' : 'mini-cell'
      container.append(cell)
    }
  }
}

function chooseLibraryPattern(pattern) {
  libraryPattern = {
    ...pattern,
    cells: pattern.cells.map((cell) => [...cell]),
  }
  elements.patternName.textContent = libraryPattern.name
  elements.patternDescription.textContent = libraryPattern.description || 'No description.'
  elements.patternDeleteButton.disabled = Boolean(libraryPattern.builtIn)
  elements.patternMetadata.innerHTML = `
    <span><strong>Category:</strong> ${libraryPattern.category}</span>
    <span><strong>Size:</strong> ${libraryPattern.width}x${libraryPattern.height}</span>
    <span><strong>Population:</strong> ${libraryPattern.cells.length}</span>
    <span><strong>Period:</strong> ${libraryPattern.period ?? 'Unknown'}</span>
    <span><strong>Speed:</strong> ${libraryPattern.speed ?? 'Stationary or unknown'}</span>
    <span><strong>Tags:</strong> ${(libraryPattern.tags || []).join(', ') || 'None'}</span>
  `
  renderMiniPattern(elements.patternPreview, libraryPattern)

  for (const item of elements.patternList.querySelectorAll('[data-pattern-id]')) {
    item.classList.toggle('is-selected', item.dataset.patternId === pattern.id)
  }
}

function filteredPatterns() {
  const search = elements.patternSearch.value.trim().toLowerCase()
  const category = elements.patternCategory.value
  const favorites = new Set(loadStringList(FAVORITES_KEY))
  const recents = loadStringList(RECENTS_KEY)
  let patterns = currentPatterns()

  if (category === 'favorites') {
    patterns = patterns.filter((pattern) => favorites.has(pattern.id))
  } else if (category === 'recent') {
    patterns = patterns
      .filter((pattern) => recents.includes(pattern.id))
      .sort((a, b) => recents.indexOf(a.id) - recents.indexOf(b.id))
  } else if (category !== 'all') {
    patterns = patterns.filter((pattern) => pattern.category === category)
  }

  if (search) {
    patterns = patterns.filter((pattern) =>
      [pattern.name, pattern.description, pattern.category, ...(pattern.tags || [])]
        .join(' ')
        .toLowerCase()
        .includes(search),
    )
  }

  return patterns.sort((a, b) => a.name.localeCompare(b.name))
}

function renderPatternLibrary() {
  const patterns = filteredPatterns()
  const favorites = new Set(loadStringList(FAVORITES_KEY))
  elements.patternList.innerHTML = ''

  if (patterns.length === 0) {
    elements.patternList.innerHTML = '<p class="empty-message">No patterns match those filters.</p>'
    libraryPattern = null
    return
  }

  for (const pattern of patterns) {
    const row = document.createElement('div')
    row.className = 'pattern-list-row'
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pattern-list-item'
    button.dataset.patternId = pattern.id
    button.innerHTML = `
      <strong>${pattern.name}</strong>
      <span>${pattern.category} - ${pattern.width}x${pattern.height} - ${pattern.cells.length} cells</span>
    `
    const favorite = document.createElement('button')
    favorite.type = 'button'
    favorite.className = 'favorite-button'
    favorite.textContent = favorites.has(pattern.id) ? '\u2605' : '\u2606'
    favorite.title = favorites.has(pattern.id) ? 'Remove favorite' : 'Add favorite'
    favorite.addEventListener('click', () => togglePatternFavorite(pattern.id))
    button.addEventListener('click', () => chooseLibraryPattern(pattern))
    row.append(button, favorite)
    elements.patternList.append(row)
  }

  chooseLibraryPattern(patterns[0])
}
function openPatternLibrary() {
  renderPatternLibrary()
  elements.patternDialog.showModal()
}

function useLibraryPattern() {
  if (!libraryPattern) {
    return
  }

  markPatternRecent(libraryPattern.id)
  selectedPattern = {
    ...libraryPattern,
    cells: libraryPattern.cells.map((cell) => [...cell]),
  }
  elements.patternDialog.close()
  setTool('pattern')
  updateStats()
}

function deleteLibraryPattern() {
  if (!libraryPattern || libraryPattern.builtIn) {
    return
  }

  patternStorage.remove(libraryPattern.id)
  renderPatternLibrary()
}

function transformLibraryPattern(operation) {
  if (!libraryPattern) {
    return
  }

  libraryPattern = transformPattern(libraryPattern, operation)
  elements.patternName.textContent = libraryPattern.name
  renderMiniPattern(elements.patternPreview, libraryPattern)
}

function cellSet(pattern) {
  return new Set(pattern.cells.map(([x, y]) => `${x}:${y}`))
}

function renderEditorGrid() {
  elements.editorGrid.innerHTML = ''
  elements.editorGrid.style.setProperty('--editor-width', editorPattern.width)
  const alive = cellSet(editorPattern)

  for (let y = 0; y < editorPattern.height; y += 1) {
    for (let x = 0; x < editorPattern.width; x += 1) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = alive.has(`${x}:${y}`) ? 'editor-cell is-alive' : 'editor-cell'
      button.dataset.x = String(x)
      button.dataset.y = String(y)
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault()
        applyEditorCell(x, y)
      })
      elements.editorGrid.append(button)
    }
  }

  for (const button of elements.editorActionButtons) {
    button.classList.toggle('is-active', button.dataset.editorAction === editorTool)
  }
}

function applyEditorCell(x, y) {
  const alive = cellSet(editorPattern)
  const key = `${x}:${y}`

  if (editorTool === 'paint') {
    alive.add(key)
  } else if (editorTool === 'erase') {
    alive.delete(key)
  }

  editorPattern.cells = [...alive].map((value) => value.split(':').map(Number))
  renderEditorGrid()
}

function openPatternEditor() {
  editorPattern = {
    id: '',
    version: 1,
    builtIn: false,
    name: 'Custom Pattern',
    description: '',
    category: 'custom',
    width: 12,
    height: 12,
    cells: [],
  }
  editorTool = 'paint'
  elements.editorName.value = editorPattern.name
  elements.editorDescription.value = ''
  elements.editorWidth.value = '12'
  elements.editorHeight.value = '12'
  renderEditorGrid()
  elements.editorDialog.showModal()
}

function resizeEditor() {
  const width = Math.max(1, Math.min(64, Number(elements.editorWidth.value)))
  const height = Math.max(1, Math.min(64, Number(elements.editorHeight.value)))
  editorPattern.width = width
  editorPattern.height = height
  editorPattern.cells = editorPattern.cells.filter(([x, y]) => x < width && y < height)
  renderEditorGrid()
}

function editorAction(action) {
  if (action === 'paint' || action === 'erase') {
    editorTool = action
    renderEditorGrid()
    return
  }

  if (action === 'clear') {
    editorPattern.cells = []
  } else if (action === 'crop') {
    editorPattern = cropPattern(editorPattern)
  } else {
    editorPattern = transformPattern(editorPattern, action)
  }

  elements.editorWidth.value = String(editorPattern.width)
  elements.editorHeight.value = String(editorPattern.height)
  renderEditorGrid()
}

function saveEditorPattern() {
  const name = elements.editorName.value.trim()
  const description = elements.editorDescription.value.trim()

  if (!name) {
    window.alert('Give the pattern a name.')
    return
  }

  if (editorPattern.cells.length === 0) {
    window.alert('The pattern cannot be empty.')
    return
  }

  const normalized = cropPattern({
    ...editorPattern,
    id: editorPattern.id || `custom-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    name,
    description,
    builtIn: false,
  })

  if (!validatePattern(normalized)) {
    window.alert('The pattern data is invalid.')
    return
  }

  patternStorage.upsert(normalized)
  selectedPattern = normalized
  elements.editorDialog.close()
  setTool('pattern')
  updateStats()
}

function currentSetup(title = 'Untitled Setup') {
  return setupPayload(startingGrid, engine.wraparound, title)
}

function loadSetup(setup) {
  const grid = cellsToGrid(setup.board.width, setup.board.height, setup.board.cells)
  engine = new LifeEngine(grid, setup.wraparound)
  startingGrid = grid.clone()
  elements.widthInput.value = String(grid.width)
  elements.heightInput.value = String(grid.height)
  elements.wrapInput.checked = Boolean(setup.wraparound)
  history.clearAll(snapshot())
  statistics.reset(engine.grid, engine.generation)
  fitBoard()
  refresh()
}

function renderSaved() {
  const items = storage.load('setups')
  elements.savedList.innerHTML = items.length
    ? ''
    : '<p class="empty-message">No saved setups yet.</p>'

  for (const setup of items) {
    const row = document.createElement('article')
    row.className = 'saved-item'
    row.innerHTML = `<div><strong>${setup.title}</strong><span>${setup.board.width}x${setup.board.height} - ${setup.board.cells.length} cells</span></div>
      <div class="saved-item__actions"><button class="button" data-load>Load</button><button class="button" data-export>Export</button><button class="button" data-delete>Delete</button></div>`
    row.querySelector('[data-load]').onclick = () => {
      loadSetup(setup)
      elements.libraryDialog.close()
    }
    row.querySelector('[data-export]').onclick = () =>
      exporter.json(setup, `${setup.title.replaceAll(' ', '-')}.life-setup.json`)
    row.querySelector('[data-delete]').onclick = () => {
      storage.remove('setups', setup.id)
      renderSaved()
    }
    elements.savedList.append(row)
  }
}

function startRecording() {
  recorder.start(framePayload(engine.grid, engine.generation))
  elements.recordButton.disabled = true
  elements.stopRecordButton.disabled = false
  elements.stateStatus.textContent = 'Recording'
}

function stopRecording() {
  activeRecording = recorder.stop({
    title: `Recording ${new Date().toLocaleString()}`,
    board: { width: engine.grid.width, height: engine.grid.height },
    wraparound: engine.wraparound,
    tickRate,
  })
  if (activeRecording) storage.upsert('recordings', activeRecording)
  elements.recordButton.disabled = false
  elements.stopRecordButton.disabled = true
  elements.webmButton.disabled = !activeRecording || activeRecording.frames.length < 2
  updateStats()
}

function loadRecordingFrame(recording, frame) {
  engine = new LifeEngine(
    cellsToGrid(recording.board.width, recording.board.height, frame.cells),
    recording.wraparound,
  )
  engine.generation = frame.generation
  refresh({ births: frame.births, deaths: frame.deaths })
}

function replay(recording) {
  setPlaying(false)
  activeRecording = recording
  elements.webmButton.disabled = recording.frames.length < 2
  elements.recordingsDialog.close()
  let index = 0
  loadRecordingFrame(recording, recording.frames[0])
  const id = setInterval(
    () => {
      index += 1
      if (index >= recording.frames.length) return clearInterval(id)
      loadRecordingFrame(recording, recording.frames[index])
    },
    1000 / Math.max(1, recording.tickRate || 5),
  )
}

function renderRecordings() {
  const items = storage.load('recordings')
  elements.recordingsList.innerHTML = items.length
    ? ''
    : '<p class="empty-message">No recordings yet.</p>'

  for (const recording of items) {
    const row = document.createElement('article')
    row.className = 'saved-item'
    row.innerHTML = `<div><strong>${recording.title}</strong><span>${recording.frames.length} frames</span></div>
      <div class="saved-item__actions"><button class="button" data-play>Replay</button><button class="button" data-export>Export</button><button class="button" data-delete>Delete</button></div>`
    row.querySelector('[data-play]').onclick = () => replay(recording)
    row.querySelector('[data-export]').onclick = () =>
      exporter.json(recording, `${recording.title.replaceAll(' ', '-')}.life-recording.json`)
    row.querySelector('[data-delete]').onclick = () => {
      storage.remove('recordings', recording.id)
      renderRecordings()
    }
    elements.recordingsList.append(row)
  }
}

async function importPayload(file) {
  try {
    const payload = JSON.parse(await file.text())
    if (payload.type === 'conway-setup' && payload.version === 1) loadSetup(payload)
    else if (payload.type === 'conway-recording' && payload.version === 1)
      storage.upsert('recordings', payload)
    else if (validatePattern(payload)) {
      patternStorage.upsert(payload)
      selectedPattern = payload
      setTool('pattern')
    } else throw new Error('Unsupported or invalid file.')
  } catch (error) {
    window.alert(error.message)
  }
  elements.importInput.value = ''
}

for (const [name, button] of elements.toolButtons.entries()) {
  button.addEventListener('click', () => setTool(name))
}

elements.playButton.addEventListener('click', () => setPlaying(!playing))
elements.mobilePlayButton.addEventListener('click', () => setPlaying(!playing))
elements.stepButton.addEventListener('click', step)
elements.mobileStepButton.addEventListener('click', step)
elements.backButton.addEventListener('click', back)
elements.resizeButton.addEventListener('click', resizeBoard)
elements.clearButton.addEventListener('click', clearBoard)
elements.newButton.addEventListener('click', newBoard)
elements.fitButton.addEventListener('click', fitBoard)
elements.resetButton.addEventListener('click', resetBoard)
elements.undoButton.addEventListener('click', undo)
elements.redoButton.addEventListener('click', redo)
elements.randomButton.addEventListener('click', openRandomDialog)
elements.patternsButton.addEventListener('click', openPatternLibrary)
elements.mobilePatternButton.addEventListener('click', openPatternLibrary)
elements.editorButton.addEventListener('click', openPatternEditor)
elements.mobilePaintButton.addEventListener('click', () => setTool('paint'))
elements.mobilePanButton.addEventListener('click', () => setTool('pan'))

elements.saveButton.addEventListener('click', () => elements.saveDialog.showModal())
elements.saveConfirm.addEventListener('click', () => {
  storage.upsert('setups', currentSetup(elements.saveTitle.value.trim() || 'Untitled Setup'))
  elements.saveDialog.close()
})
elements.saveCancel.addEventListener('click', () => elements.saveDialog.close())
elements.saveClose.addEventListener('click', () => elements.saveDialog.close())
elements.libraryButton.addEventListener('click', () => {
  renderSaved()
  elements.libraryDialog.showModal()
})
elements.libraryClose.addEventListener('click', () => elements.libraryDialog.close())
elements.importButton.addEventListener('click', () => elements.importInput.click())
elements.importInput.addEventListener(
  'change',
  () => elements.importInput.files[0] && importPayload(elements.importInput.files[0]),
)
elements.shareButton.addEventListener('click', () => {
  const setup = currentSetup('Shared Setup')
  elements.shareCode.value = codec.encode(setup)
  elements.shareUrl.value = codec.url(setup)
  elements.shareDialog.showModal()
})
elements.shareClose.addEventListener('click', () => elements.shareDialog.close())
elements.copyCode.addEventListener('click', () =>
  navigator.clipboard.writeText(elements.shareCode.value),
)
elements.copyUrl.addEventListener('click', () =>
  navigator.clipboard.writeText(elements.shareUrl.value),
)
elements.pngButton.addEventListener('click', () =>
  exporter.png(elements.canvas, `conway-${engine.generation}.png`),
)
elements.recordButton.addEventListener('click', startRecording)
elements.stopRecordButton.addEventListener('click', stopRecording)
elements.recordingsButton.addEventListener('click', () => {
  renderRecordings()
  elements.recordingsDialog.showModal()
})
elements.recordingsClose.addEventListener('click', () => elements.recordingsDialog.close())
elements.webmButton.addEventListener('click', async () => {
  if (!activeRecording) return
  const before = snapshot()
  try {
    await exporter.webm(
      elements.canvas,
      activeRecording.frames,
      (frame) => loadRecordingFrame(activeRecording, frame),
      Math.min(30, Math.max(1, activeRecording.tickRate || 5)),
      `${activeRecording.title.replaceAll(' ', '-')}.webm`,
    )
  } catch (error) {
    window.alert(error.message)
  } finally {
    applySnapshot(before)
  }
})
elements.themeButton.addEventListener('click', cycleTheme)
elements.helpButton.addEventListener('click', () => elements.helpDialog.showModal())
elements.mobileMoreButton.addEventListener('click', () => elements.helpDialog.showModal())
elements.helpClose.addEventListener('click', () => elements.helpDialog.close())
elements.storageButton.addEventListener('click', openStorageManager)
elements.storageClose.addEventListener('click', () => elements.storageDialog.close())
elements.clearSetups.addEventListener('click', () => {
  storage.clear('setups')
  openStorageManager()
})
elements.clearRecordings.addEventListener('click', () => {
  storage.clear('recordings')
  openStorageManager()
})
elements.clearPatterns.addEventListener('click', () => {
  localStorage.removeItem('conway-sandbox.custom-patterns.v1')
  openStorageManager()
})
elements.clearAll.addEventListener('click', () => {
  if (window.confirm('Clear all Conway Sandbox data stored in this browser?')) {
    storage.clearAll()
    window.location.reload()
  }
})
elements.onboardingClose.addEventListener('click', () => {
  localStorage.setItem('conway-sandbox.onboarding-complete', 'true')
  elements.onboardingDialog.close()
})
window.addEventListener('keydown', handleKeyboard)

elements.wrapInput.addEventListener('change', () => {
  engine.wraparound = elements.wrapInput.checked
})

elements.historyInput.addEventListener('change', () => {
  try {
    history.setLimit(Number(elements.historyInput.value))
    updateHistoryControls()
  } catch (error) {
    window.alert(error.message)
    elements.historyInput.value = String(history.limit)
  }
})

elements.speedInput.addEventListener('input', () => {
  tickRate = Number(elements.speedInput.value)

  if (playing) {
    startTimer()
  }

  updateStats()
})

elements.timelineInput.addEventListener('input', () => {
  setPlaying(false)
  applySnapshot(history.seek(Number(elements.timelineInput.value)))
})

elements.randomActions.preview.addEventListener('click', previewRandom)
elements.randomActions.regenerate.addEventListener('click', regenerateSeed)
elements.randomActions.cancel.addEventListener('click', cancelRandom)
elements.randomActions.accept.addEventListener('click', acceptRandom)
elements.randomDialog.addEventListener('cancel', (event) => {
  event.preventDefault()
  cancelRandom()
})

elements.patternCloseButton.addEventListener('click', () => elements.patternDialog.close())
elements.patternUseButton.addEventListener('click', useLibraryPattern)
elements.patternDeleteButton.addEventListener('click', deleteLibraryPattern)
elements.patternSearch.addEventListener('input', renderPatternLibrary)
elements.patternCategory.addEventListener('change', renderPatternLibrary)
elements.patternRleExport.addEventListener('click', exportSelectedPatternRle)
elements.patternRleImport.addEventListener('click', () => elements.rleImportInput.click())
elements.rleImportInput.addEventListener('change', () => {
  const [file] = elements.rleImportInput.files
  if (file) importRleFile(file)
})

for (const button of elements.patternTransformButtons) {
  button.addEventListener('click', () => transformLibraryPattern(button.dataset.transform))
}

elements.editorResizeButton.addEventListener('click', resizeEditor)
elements.editorSaveButton.addEventListener('click', saveEditorPattern)
elements.editorCancelButton.addEventListener('click', () => elements.editorDialog.close())
elements.editorCloseButton.addEventListener('click', () => elements.editorDialog.close())

for (const button of elements.editorActionButtons) {
  button.addEventListener('click', () => editorAction(button.dataset.editorAction))
}

new InputManager(elements.canvas, camera, {
  getTool: () => tool,
  editCell,
  beginEditGesture,
  endEditGesture,
  pointerHover: (cell) => {
    hoverCell = cell
    render()
  },
  requestRender: render,
})

window.addEventListener('resize', () => window.requestAnimationFrame(render))

try {
  const shared = codec.read()
  if (shared?.type === 'conway-setup') loadSetup(shared)
} catch {
  window.alert('The shared URL could not be decoded.')
}

const savedTheme = localStorage.getItem('conway-sandbox.theme') || 'dark'
document.documentElement.dataset.theme = savedTheme
elements.themeButton.textContent = `Theme: ${savedTheme}`

window.addEventListener('error', (event) => {
  console.error(event.error || event.message)
  elements.stateStatus.textContent = 'Recovered from an error'
})

if (!localStorage.getItem('conway-sandbox.onboarding-complete')) {
  window.setTimeout(() => elements.onboardingDialog.showModal(), 250)
}

registerPwa()

setTool('paint')
window.requestAnimationFrame(() => {
  fitBoard()
  refresh()
})
