function createButton(label, options = {}) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = options.className ?? 'button'
  button.textContent = label

  if (options.title) {
    button.title = options.title
  }

  return button
}

function createNumberField(label, value, minimum, maximum) {
  const wrapper = document.createElement('label')
  wrapper.className = 'field'
  const text = document.createElement('span')
  text.textContent = label
  const input = document.createElement('input')
  input.type = 'number'
  input.value = String(value)
  input.min = String(minimum)
  input.max = String(maximum)
  wrapper.append(text, input)
  return { wrapper, input }
}

function createSelectField(label, values) {
  const wrapper = document.createElement('label')
  wrapper.className = 'field'
  const text = document.createElement('span')
  text.textContent = label
  const select = document.createElement('select')

  for (const [value, name] of values) {
    const option = document.createElement('option')
    option.value = value
    option.textContent = name
    select.append(option)
  }

  wrapper.append(text, select)
  return { wrapper, select }
}

function createStat(label, key, value) {
  const item = document.createElement('div')
  item.className = 'stat-card'
  const term = document.createElement('dt')
  term.textContent = label
  const description = document.createElement('dd')
  description.dataset.stat = key
  description.textContent = value
  item.append(term, description)
  return item
}

export function createAppShell(projectInfo) {
  const shell = document.createElement('div')
  shell.className = 'app-shell'
  shell.innerHTML = `
    <header class="app-header">
      <div class="brand">
        <h1>${projectInfo.name}</h1>
        <p>${projectInfo.stage} - v${projectInfo.version}</p>
      </div>
      <nav class="header-actions" aria-label="Application actions"></nav>
    </header>
    <main class="workspace">
      <section class="panel tools-panel">
        <h2 class="panel__title">Tools</h2>
        <div class="tool-grid"></div>
        <div class="settings-card board-settings"></div>
      </section>
      <section class="board-panel" aria-label="Game board">
        <canvas class="life-canvas" aria-label="Conway Game of Life board"></canvas>
      </section>
      <section class="panel stats-panel">
        <h2 class="panel__title">Statistics</h2>
        <dl class="stats-list"></dl>
        <div class="instructions">
          <strong>Controls</strong>
          <span>Draw with the active tool.</span>
          <span>Mouse wheel or pinch to zoom.</span>
          <span>Right-drag, middle-drag, Shift-drag, or Pan to move.</span>
        </div>
      </section>
    </main>
    <footer class="playback-bar"></footer>
    <nav class="mobile-nav" aria-label="Mobile controls"></nav>
  `

  const headerActions = shell.querySelector('.header-actions')
  const newButton = createButton('New')
  const undoButton = createButton('Undo')
  const redoButton = createButton('Redo')
  const randomButton = createButton('Random')
  const patternsButton = createButton('Patterns')
  const editorButton = createButton('Pattern editor')
  const fitButton = createButton('Fit board')
  const saveButton = createButton('Save')
  const libraryButton = createButton('Library')
  const importButton = createButton('Import')
  const shareButton = createButton('Share')
  const pngButton = createButton('PNG')
  const themeButton = createButton('Theme')
  const storageButton = createButton('Storage')
  const helpButton = createButton('Help')
  const resetButton = createButton('Reset')
  headerActions.append(
    newButton,
    undoButton,
    redoButton,
    randomButton,
    patternsButton,
    editorButton,
    fitButton,
    saveButton,
    libraryButton,
    importButton,
    shareButton,
    pngButton,
    themeButton,
    storageButton,
    helpButton,
    resetButton,
  )

  const toolGrid = shell.querySelector('.tool-grid')
  const toolButtons = new Map()

  for (const tool of ['paint', 'erase', 'toggle', 'pan', 'pattern']) {
    const button = createButton(tool[0].toUpperCase() + tool.slice(1), {
      className: 'tool-button',
    })
    button.dataset.tool = tool
    toolButtons.set(tool, button)
    toolGrid.append(button)
  }

  const boardSettings = shell.querySelector('.board-settings')
  const widthField = createNumberField('Width', 80, 5, 500)
  const heightField = createNumberField('Height', 50, 5, 500)
  const historyField = createNumberField('History', 250, 10, 5000)
  const wrapLabel = document.createElement('label')
  wrapLabel.className = 'check-field'
  const wrapInput = document.createElement('input')
  wrapInput.type = 'checkbox'
  wrapLabel.append(wrapInput, document.createTextNode(' Wraparound edges'))
  const resizeButton = createButton('Resize board')
  const clearButton = createButton('Clear board')
  boardSettings.append(
    widthField.wrapper,
    heightField.wrapper,
    historyField.wrapper,
    wrapLabel,
    resizeButton,
    clearButton,
  )

  const statsList = shell.querySelector('.stats-list')
  statsList.append(
    createStat('Generation', 'generation', '0'),
    createStat('Living cells', 'living', '0'),
    createStat('Births', 'births', '0'),
    createStat('Deaths', 'deaths', '0'),
    createStat('Density', 'density', '0%'),
    createStat('Tick speed', 'speed', '5 / sec'),
    createStat('History states', 'history', '1'),
    createStat('Selected pattern', 'pattern', 'None'),
    createStat('Peak population', 'peak', '0'),
    createStat('World status', 'worldStatus', 'Ready'),
  )

  const chartsPanel = document.createElement('section')
  chartsPanel.className = 'charts-panel'
  chartsPanel.innerHTML = `
    <h3>Population history</h3>
    <canvas class="stats-chart" data-population-chart aria-label="Population over generations"></canvas>
    <h3>Births and deaths</h3>
    <canvas class="stats-chart" data-change-chart aria-label="Births and deaths over generations"></canvas>
  `
  shell.querySelector('.stats-panel').append(chartsPanel)

  const playback = shell.querySelector('.playback-bar')
  const playbackButtons = document.createElement('div')
  playbackButtons.className = 'playback-buttons'
  const backButton = createButton('Back')
  const playButton = createButton('Play', { className: 'button button--primary' })
  const stepButton = createButton('Step')
  playbackButtons.append(backButton, playButton, stepButton)

  const timelineWrap = document.createElement('div')
  timelineWrap.className = 'timeline-control'
  const generationStatus = document.createElement('span')
  generationStatus.textContent = 'Generation 0'
  const timelineInput = document.createElement('input')
  timelineInput.type = 'range'
  timelineInput.min = '0'
  timelineInput.max = '0'
  timelineInput.value = '0'
  const stateStatus = document.createElement('span')
  stateStatus.textContent = 'Paused'
  timelineWrap.append(generationStatus, timelineInput, stateStatus)

  const speedControl = document.createElement('label')
  speedControl.className = 'speed-control'
  speedControl.innerHTML = '<span>Speed</span>'
  const speedInput = document.createElement('input')
  speedInput.type = 'range'
  speedInput.min = '1'
  speedInput.max = '30'
  speedInput.value = '5'
  speedControl.append(speedInput)
  const recordingControls = document.createElement('div')
  recordingControls.className = 'recording-controls'
  const recordButton = createButton('Record')
  const stopRecordButton = createButton('Stop')
  const recordingsButton = createButton('Recordings')
  const webmButton = createButton('WebM')
  stopRecordButton.disabled = true
  webmButton.disabled = true
  recordingControls.append(recordButton, stopRecordButton, recordingsButton, webmButton)
  playback.append(playbackButtons, timelineWrap, speedControl, recordingControls)

  const mobileNav = shell.querySelector('.mobile-nav')
  const mobilePaintButton = createButton('Paint', { className: 'mobile-nav__button' })
  const mobilePanButton = createButton('Pan', { className: 'mobile-nav__button' })
  const mobilePatternButton = createButton('Patterns', { className: 'mobile-nav__button' })
  const mobilePlayButton = createButton('Play', {
    className: 'mobile-nav__button mobile-nav__button--primary',
  })
  const mobileStepButton = createButton('Step', { className: 'mobile-nav__button' })
  const mobileMoreButton = createButton('More', { className: 'mobile-nav__button' })
  mobileNav.append(
    mobilePaintButton,
    mobilePanButton,
    mobilePatternButton,
    mobilePlayButton,
    mobileStepButton,
    mobileMoreButton,
  )

  const randomDialog = document.createElement('dialog')
  randomDialog.className = 'dialog'
  randomDialog.innerHTML = `
    <form method="dialog" class="dialog__content">
      <div class="dialog__header">
        <div>
          <h2>Random generation</h2>
          <p>Create a repeatable starting board.</p>
        </div>
        <button class="dialog__close" value="cancel" aria-label="Close">X</button>
      </div>
      <div class="dialog__grid random-fields"></div>
      <div class="dialog__actions">
        <button type="button" class="button" data-random-action="preview">Preview</button>
        <button type="button" class="button" data-random-action="regenerate">Regenerate seed</button>
        <button type="button" class="button" data-random-action="cancel">Cancel</button>
        <button type="button" class="button button--primary" data-random-action="accept">Accept</button>
      </div>
    </form>
  `

  const randomFields = randomDialog.querySelector('.random-fields')
  const countModeField = createSelectField('Amount type', [
    ['percentage', 'Percentage'],
    ['exact', 'Exact cells'],
  ])
  const amountField = createNumberField('Amount', 20, 0, 250000)
  const seedField = document.createElement('label')
  seedField.className = 'field'
  seedField.innerHTML = '<span>Seed</span>'
  const seedInput = document.createElement('input')
  seedInput.type = 'text'
  seedInput.value = 'conway'
  seedField.append(seedInput)
  const distributionField = createSelectField('Distribution', [
    ['uniform', 'Uniform'],
    ['center', 'Center weighted'],
    ['clustered', 'Clustered'],
    ['sparse', 'Sparse separated'],
  ])
  const proximityField = createNumberField('Proximity', 70, 0, 100)
  const clusterCountField = createNumberField('Clusters', 5, 1, 100)
  const clusterRadiusField = createNumberField('Cluster radius', 8, 1, 500)
  const symmetryField = createSelectField('Symmetry', [
    ['none', 'None'],
    ['horizontal', 'Horizontal'],
    ['vertical', 'Vertical'],
    ['rotational', 'Rotational'],
    ['four-way', 'Four-way'],
  ])

  randomFields.append(
    countModeField.wrapper,
    amountField.wrapper,
    seedField,
    distributionField.wrapper,
    proximityField.wrapper,
    clusterCountField.wrapper,
    clusterRadiusField.wrapper,
    symmetryField.wrapper,
  )

  const patternDialog = document.createElement('dialog')
  patternDialog.className = 'dialog dialog--wide'
  patternDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header">
        <div>
          <h2>Pattern library</h2>
          <p>Select a pattern, transform it, then stamp it onto the board.</p>
        </div>
        <button class="dialog__close" data-pattern-close aria-label="Close">X</button>
      </div>
      <div class="pattern-browser-controls">
        <input type="search" data-pattern-search placeholder="Search patterns, tags, or categories">
        <select data-pattern-category>
          <option value="all">All categories</option>
          <option value="favorites">Favorites</option>
          <option value="recent">Recently used</option>
          <option value="still-life">Still lifes</option>
          <option value="oscillator">Oscillators</option>
          <option value="spaceship">Spaceships</option>
          <option value="methuselah">Methuselahs</option>
          <option value="gun">Guns</option>
          <option value="constellation">Constellations</option>
          <option value="custom">Custom</option>
        </select>
        <button type="button" class="button" data-pattern-rle-import>Import RLE</button>
        <input type="file" accept=".rle,text/plain" hidden data-rle-import-input>
      </div>
      <div class="pattern-library-layout">
        <aside class="pattern-list" data-pattern-list></aside>
        <section class="pattern-preview-panel">
          <h3 data-pattern-name>No pattern selected</h3>
          <p data-pattern-description>Select something from the library.</p>
          <div class="pattern-metadata" data-pattern-metadata></div>
          <div class="mini-pattern-grid" data-pattern-preview></div>
          <div class="pattern-transform-row">
            <button type="button" class="button" data-transform="rotate-left">Rotate left</button>
            <button type="button" class="button" data-transform="rotate-right">Rotate right</button>
            <button type="button" class="button" data-transform="flip-horizontal">Flip horizontal</button>
            <button type="button" class="button" data-transform="flip-vertical">Flip vertical</button>
          </div>
          <div class="dialog__actions">
            <button type="button" class="button" data-pattern-rle-export>Export RLE</button>
            <button type="button" class="button" data-pattern-delete>Delete custom</button>
            <button type="button" class="button button--primary" data-pattern-use>Use pattern</button>
          </div>
        </section>
      </div>
    </div>
  `

  const editorDialog = document.createElement('dialog')
  editorDialog.className = 'dialog dialog--wide'
  editorDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header">
        <div>
          <h2>Pattern editor</h2>
          <p>Paint a reusable cluster and save it locally.</p>
        </div>
        <button class="dialog__close" data-editor-close aria-label="Close">X</button>
      </div>
      <div class="editor-layout">
        <section class="editor-controls">
          <label class="field"><span>Name</span><input type="text" data-editor-name value="Custom Pattern"></label>
          <label class="field"><span>Description</span><input type="text" data-editor-description value=""></label>
          <label class="field"><span>Width</span><input type="number" min="1" max="64" value="12" data-editor-width></label>
          <label class="field"><span>Height</span><input type="number" min="1" max="64" value="12" data-editor-height></label>
          <button type="button" class="button" data-editor-resize>Resize canvas</button>
          <div class="pattern-transform-row">
            <button type="button" class="button" data-editor-action="paint">Paint</button>
            <button type="button" class="button" data-editor-action="erase">Erase</button>
            <button type="button" class="button" data-editor-action="clear">Clear</button>
            <button type="button" class="button" data-editor-action="crop">Crop</button>
            <button type="button" class="button" data-editor-action="rotate-left">Rotate left</button>
            <button type="button" class="button" data-editor-action="rotate-right">Rotate right</button>
            <button type="button" class="button" data-editor-action="flip-horizontal">Flip horizontal</button>
            <button type="button" class="button" data-editor-action="flip-vertical">Flip vertical</button>
          </div>
        </section>
        <section class="editor-grid-wrap">
          <div class="pattern-editor-grid" data-editor-grid></div>
        </section>
      </div>
      <div class="dialog__actions">
        <button type="button" class="button" data-editor-cancel>Cancel</button>
        <button type="button" class="button button--primary" data-editor-save>Save pattern</button>
      </div>
    </div>
  `

  const saveDialog = document.createElement('dialog')
  saveDialog.className = 'dialog'
  saveDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Save setup</h2><p>Store the current starting arrangement locally.</p></div><button class="dialog__close" data-save-close>X</button></div>
      <label class="field"><span>Title</span><input type="text" data-save-title value="Untitled Setup"></label>
      <div class="dialog__actions"><button class="button" data-save-cancel>Cancel</button><button class="button button--primary" data-save-confirm>Save</button></div>
    </div>
  `

  const libraryDialog = document.createElement('dialog')
  libraryDialog.className = 'dialog dialog--wide'
  libraryDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Saved setups</h2><p>Load, export, or delete local saves.</p></div><button class="dialog__close" data-library-close>X</button></div>
      <div class="saved-list" data-saved-list></div>
    </div>
  `

  const recordingsDialog = document.createElement('dialog')
  recordingsDialog.className = 'dialog dialog--wide'
  recordingsDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Recordings</h2><p>Replay, export, or delete recordings.</p></div><button class="dialog__close" data-recordings-close>X</button></div>
      <div class="saved-list" data-recordings-list></div>
    </div>
  `

  const shareDialog = document.createElement('dialog')
  shareDialog.className = 'dialog'
  shareDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Share setup</h2><p>Copy a code or complete URL.</p></div><button class="dialog__close" data-share-close>X</button></div>
      <label class="field field--stacked"><span>Code</span><textarea data-share-code rows="4" readonly></textarea></label>
      <label class="field field--stacked"><span>URL</span><textarea data-share-url rows="4" readonly></textarea></label>
      <div class="dialog__actions"><button class="button" data-copy-code>Copy code</button><button class="button button--primary" data-copy-url>Copy URL</button></div>
    </div>
  `

  const helpDialog = document.createElement('dialog')
  helpDialog.className = 'dialog dialog--wide'
  helpDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Help and shortcuts</h2><p>The civilized way to control cellular chaos.</p></div><button class="dialog__close" data-help-close aria-label="Close help">X</button></div>
      <div class="help-grid">
        <section><h3>Keyboard</h3><dl><div><dt>Space</dt><dd>Play or pause</dd></div><div><dt>Right arrow</dt><dd>Step forward</dd></div><div><dt>Left arrow</dt><dd>Step backward</dd></div><div><dt>Ctrl+Z / Ctrl+Y</dt><dd>Undo / redo</dd></div><div><dt>P, E, T, H</dt><dd>Paint, erase, toggle, pan</dd></div><div><dt>F</dt><dd>Fit board</dd></div><div><dt>?</dt><dd>Open help</dd></div></dl></section>
        <section><h3>Detection</h3><p>Stable worlds, extinction, and repeating cycles are detected from exact board states. Cycle detection keeps a bounded history so the browser does not slowly become a memorial to one oscillator.</p></section>
      </div>
    </div>
  `
  const storageDialog = document.createElement('dialog')
  storageDialog.className = 'dialog'
  storageDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Storage manager</h2><p>Review and clear locally stored data.</p></div><button class="dialog__close" data-storage-close aria-label="Close storage manager">X</button></div>
      <div class="storage-summary" data-storage-summary></div>
      <div class="dialog__actions"><button class="button" data-clear-recordings>Clear recordings</button><button class="button" data-clear-setups>Clear setups</button><button class="button" data-clear-patterns>Clear custom patterns</button><button class="button" data-clear-all>Clear all local data</button></div>
    </div>
  `
  const onboardingDialog = document.createElement('dialog')
  onboardingDialog.className = 'dialog'
  onboardingDialog.innerHTML = `
    <div class="dialog__content">
      <div class="dialog__header"><div><h2>Welcome to Conway Sandbox</h2><p>Draw cells, place patterns, run time, and inspect what survives.</p></div></div>
      <ol class="onboarding-list"><li>Paint cells or open Patterns.</li><li>Press Play or Space.</li><li>Use Back and the timeline to rewind.</li><li>Save or share anything worth preserving.</li></ol>
      <div class="dialog__actions"><button class="button button--primary" data-onboarding-close>Start experimenting</button></div>
    </div>
  `

  const importInput = document.createElement('input')
  importInput.type = 'file'
  importInput.accept = '.json,.life-setup,.life-recording,.life-pattern,application/json'
  importInput.hidden = true

  document.body.append(
    randomDialog,
    patternDialog,
    editorDialog,
    saveDialog,
    libraryDialog,
    recordingsDialog,
    shareDialog,
    helpDialog,
    storageDialog,
    onboardingDialog,
    importInput,
  )

  const canvas = shell.querySelector('.life-canvas')
  canvas.style.touchAction = 'none'

  return {
    shell,
    elements: {
      canvas,
      toolButtons,
      widthInput: widthField.input,
      heightInput: heightField.input,
      historyInput: historyField.input,
      wrapInput,
      resizeButton,
      clearButton,
      newButton,
      undoButton,
      redoButton,
      randomButton,
      patternsButton,
      editorButton,
      fitButton,
      saveButton,
      libraryButton,
      importButton,
      shareButton,
      pngButton,
      themeButton,
      storageButton,
      helpButton,
      resetButton,
      backButton,
      playButton,
      stepButton,
      speedInput,
      recordButton,
      stopRecordButton,
      recordingsButton,
      webmButton,
      timelineInput,
      mobilePaintButton,
      mobilePanButton,
      mobilePatternButton,
      mobilePlayButton,
      mobileStepButton,
      mobileMoreButton,
      randomDialog,
      randomInputs: {
        countMode: countModeField.select,
        amount: amountField.input,
        seed: seedInput,
        distribution: distributionField.select,
        proximity: proximityField.input,
        clusterCount: clusterCountField.input,
        clusterRadius: clusterRadiusField.input,
        symmetry: symmetryField.select,
      },
      randomActions: Object.fromEntries(
        [...randomDialog.querySelectorAll('[data-random-action]')].map((button) => [
          button.dataset.randomAction,
          button,
        ]),
      ),
      patternDialog,
      patternList: patternDialog.querySelector('[data-pattern-list]'),
      patternSearch: patternDialog.querySelector('[data-pattern-search]'),
      patternCategory: patternDialog.querySelector('[data-pattern-category]'),
      patternMetadata: patternDialog.querySelector('[data-pattern-metadata]'),
      patternRleImport: patternDialog.querySelector('[data-pattern-rle-import]'),
      patternRleExport: patternDialog.querySelector('[data-pattern-rle-export]'),
      rleImportInput: patternDialog.querySelector('[data-rle-import-input]'),
      patternName: patternDialog.querySelector('[data-pattern-name]'),
      patternDescription: patternDialog.querySelector('[data-pattern-description]'),
      patternPreview: patternDialog.querySelector('[data-pattern-preview]'),
      patternUseButton: patternDialog.querySelector('[data-pattern-use]'),
      patternDeleteButton: patternDialog.querySelector('[data-pattern-delete]'),
      patternCloseButton: patternDialog.querySelector('[data-pattern-close]'),
      patternTransformButtons: [...patternDialog.querySelectorAll('[data-transform]')],
      editorDialog,
      editorName: editorDialog.querySelector('[data-editor-name]'),
      editorDescription: editorDialog.querySelector('[data-editor-description]'),
      editorWidth: editorDialog.querySelector('[data-editor-width]'),
      editorHeight: editorDialog.querySelector('[data-editor-height]'),
      editorResizeButton: editorDialog.querySelector('[data-editor-resize]'),
      editorGrid: editorDialog.querySelector('[data-editor-grid]'),
      editorActionButtons: [...editorDialog.querySelectorAll('[data-editor-action]')],
      editorSaveButton: editorDialog.querySelector('[data-editor-save]'),
      editorCancelButton: editorDialog.querySelector('[data-editor-cancel]'),
      editorCloseButton: editorDialog.querySelector('[data-editor-close]'),
      saveDialog,
      saveTitle: saveDialog.querySelector('[data-save-title]'),
      saveConfirm: saveDialog.querySelector('[data-save-confirm]'),
      saveCancel: saveDialog.querySelector('[data-save-cancel]'),
      saveClose: saveDialog.querySelector('[data-save-close]'),
      libraryDialog,
      savedList: libraryDialog.querySelector('[data-saved-list]'),
      libraryClose: libraryDialog.querySelector('[data-library-close]'),
      recordingsDialog,
      recordingsList: recordingsDialog.querySelector('[data-recordings-list]'),
      recordingsClose: recordingsDialog.querySelector('[data-recordings-close]'),
      shareDialog,
      shareCode: shareDialog.querySelector('[data-share-code]'),
      shareUrl: shareDialog.querySelector('[data-share-url]'),
      shareClose: shareDialog.querySelector('[data-share-close]'),
      copyCode: shareDialog.querySelector('[data-copy-code]'),
      copyUrl: shareDialog.querySelector('[data-copy-url]'),
      helpDialog,
      helpClose: helpDialog.querySelector('[data-help-close]'),
      storageDialog,
      storageClose: storageDialog.querySelector('[data-storage-close]'),
      storageSummary: storageDialog.querySelector('[data-storage-summary]'),
      clearRecordings: storageDialog.querySelector('[data-clear-recordings]'),
      clearSetups: storageDialog.querySelector('[data-clear-setups]'),
      clearPatterns: storageDialog.querySelector('[data-clear-patterns]'),
      clearAll: storageDialog.querySelector('[data-clear-all]'),
      onboardingDialog,
      onboardingClose: onboardingDialog.querySelector('[data-onboarding-close]'),
      populationChart: shell.querySelector('[data-population-chart]'),
      changeChart: shell.querySelector('[data-change-chart]'),
      importInput,
      stats: Object.fromEntries(
        [...shell.querySelectorAll('[data-stat]')].map((element) => [
          element.dataset.stat,
          element,
        ]),
      ),
      generationStatus,
      stateStatus,
    },
  }
}
