(() => {
  const form = document.querySelector('#size-form');
  const grid = document.querySelector('#grid');
  const buttons = [...document.querySelectorAll('.mode-button')];
  const hint = document.querySelector('#mode-hint');
  const modeLabel = document.querySelector('#mode-label');
  const boardSize = document.querySelector('#board-size');
  const paletteSwatches = document.querySelector('#palette-swatches');
  const selectedColorName = document.querySelector('#selected-color-name');
  const fillColors = [
    { name: 'Ink', value: '#20252b' },
    { name: 'Rose', value: '#f4c2cc' },
    { name: 'Peach', value: '#f7d1ba' },
    { name: 'Butter', value: '#f2e4a6' },
    { name: 'Sage', value: '#c7d9b2' },
    { name: 'Mint', value: '#bfe3d0' },
    { name: 'Aqua', value: '#b9e3e5' },
    { name: 'Sky', value: '#bfd9f2' },
    { name: 'Periwinkle', value: '#c5c9ef' },
    { name: 'Lilac', value: '#d4c5ee' },
    { name: 'Blush', value: '#ebc6df' }
  ];
  const paletteButtons = [];
  const hints = {
    fill: 'Choose a shade, then click a square to apply it or clear a matching fill. Pastels can sit under letters.',
    letter: 'Tap an empty square to add a letter. Drag a letter or tap it, then tap an empty square, to move it.',
    wall: 'Drag across cells to outline a rectangular room. Tap an inside line to add or remove it.'
  };
  let mode = 'fill';
  let rows = 8;
  let cols = 8;
  let cells = [];
  let selectedFill = fillColors[0].value;
  let selectedCell = null;
  let touchLetterDrag = null;
  let wallDrag = null;
  let wallPreviewCells = [];
  let suppressWallClickUntil = 0;
  let suppressedClick = null;

  try {
    const saved = JSON.parse(localStorage.getItem('murdoku-paper-save') || 'null');
    if (saved && Number.isInteger(saved.rows) && Number.isInteger(saved.cols) && saved.rows >= 1 && saved.rows <= 24 && saved.cols >= 1 && saved.cols <= 24 && Array.isArray(saved.cells) && saved.cells.length === saved.rows * saved.cols) {
      rows = saved.rows;
      cols = saved.cols;
      if (fillColors.some(color => color.value === saved.fillColor)) selectedFill = saved.fillColor;
      cells = saved.cells.map(cell => ({ filled: Boolean(cell.filled), fillColor: fillColors.some(color => color.value === cell.fillColor) ? cell.fillColor : cell.filled ? fillColors[0].value : '', letter: typeof cell.letter === 'string' ? cell.letter.slice(0, 1) : '', wallRight: Boolean(cell.wallRight), wallBottom: Boolean(cell.wallBottom), element: null }));
      document.querySelector('#height').value = rows;
      document.querySelector('#width').value = cols;
    }
  } catch (_) { /* Start with an empty grid if local data is unavailable. */ }

  function saveGrid() {
    try {
      localStorage.setItem('murdoku-paper-save', JSON.stringify({ rows, cols, fillColor: selectedFill, cells: cells.map(({ filled, fillColor, letter, wallRight, wallBottom }) => ({ filled, fillColor, letter, wallRight, wallBottom })) }));
    } catch (_) { /* The puzzle remains usable if storage is disabled. */ }
  }

  function setMode(next) {
    mode = next;
    buttons.forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    hint.textContent = hints[mode];
    modeLabel.textContent = `${mode === 'letter' ? 'Letter' : mode[0].toUpperCase() + mode.slice(1)} mode`;
    grid.dataset.mode = mode;
  }

  function selectFillColor(color) {
    selectedFill = color.value;
    selectedColorName.textContent = color.name;
    paletteButtons.forEach(({ button, option }) => button.setAttribute('aria-pressed', String(option.value === selectedFill)));
    saveGrid();
  }

  function slightlyDarken(hex) {
    return `#${[1, 3, 5].map(index => Math.round(parseInt(hex.slice(index, index + 2), 16) * 0.82).toString(16).padStart(2, '0')).join('')}`;
  }

  function canHoldLetter(cell) {
    return !cell.filled || cell.fillColor !== fillColors[0].value;
  }

  function clearWallPreview() {
    wallPreviewCells.forEach(cell => cell.element.classList.remove('wall-preview'));
    wallPreviewCells = [];
  }

  function setWallPreview(startIndex, endIndex) {
    clearWallPreview();
    const startRow = Math.floor(startIndex / cols);
    const startCol = startIndex % cols;
    const endRow = Math.floor(endIndex / cols);
    const endCol = endIndex % cols;
    const top = Math.min(startRow, endRow);
    const bottom = Math.max(startRow, endRow);
    const left = Math.min(startCol, endCol);
    const right = Math.max(startCol, endCol);
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const cell = cells[row * cols + col];
        cell.element.classList.add('wall-preview');
        wallPreviewCells.push(cell);
      }
    }
  }

  function drawWallRectangle(startIndex, endIndex) {
    const startRow = Math.floor(startIndex / cols);
    const startCol = startIndex % cols;
    const endRow = Math.floor(endIndex / cols);
    const endCol = endIndex % cols;
    const top = Math.min(startRow, endRow);
    const bottom = Math.max(startRow, endRow);
    const left = Math.min(startCol, endCol);
    const right = Math.max(startCol, endCol);
    for (let row = top; row <= bottom; row++) {
      if (left > 0) cells[row * cols + left - 1].wallRight = true;
      if (right < cols - 1) cells[row * cols + right].wallRight = true;
    }
    for (let col = left; col <= right; col++) {
      if (top > 0) cells[(top - 1) * cols + col].wallBottom = true;
      if (bottom < rows - 1) cells[bottom * cols + col].wallBottom = true;
    }
  }

  selectedColorName.textContent = fillColors.find(color => color.value === selectedFill)?.name || fillColors[0].name;
  fillColors.forEach(color => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'palette-swatch';
    button.style.backgroundColor = color.value;
    button.title = color.name;
    button.setAttribute('aria-label', `${color.name} fill color`);
    button.setAttribute('aria-pressed', String(color.value === selectedFill));
    button.addEventListener('click', () => selectFillColor(color));
    paletteButtons.push({ button, option: color });
    paletteSwatches.append(button);
  });

  function refreshRelated() {
    const letterRows = new Set();
    const letterCols = new Set();
    cells.forEach((cell, index) => {
      if (cell.letter) {
        letterRows.add(Math.floor(index / cols));
        letterCols.add(index % cols);
      }
    });
    cells.forEach((cell, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const related = letterRows.has(row) || letterCols.has(col);
      cell.element.classList.toggle('related', related);
      cell.element.classList.toggle('filled', cell.filled);
      cell.element.classList.toggle('lettered', Boolean(cell.letter));
      cell.element.classList.toggle('selected-letter', cell === selectedCell);
      cell.element.classList.toggle('wall-right', cell.wallRight);
      cell.element.classList.toggle('wall-bottom', cell.wallBottom);
      cell.element.style.setProperty('--fill-color', cell.fillColor || fillColors[0].value);
      cell.element.style.setProperty('--fill-ink', cell.fillColor === fillColors[0].value ? '#fff' : '#293747');
      cell.element.style.setProperty('--related-fill-color', cell.fillColor && cell.fillColor !== fillColors[0].value ? slightlyDarken(cell.fillColor) : cell.fillColor || fillColors[0].value);
      cell.element.textContent = cell.letter || '';
      cell.element.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}${cell.filled ? ', filled' : ''}${cell.letter ? `, letter ${cell.letter}` : ''}`);
    });
    saveGrid();
  }

  function editLetter(cell) {
    if (mode !== 'letter' || !canHoldLetter(cell)) return;
    selectedCell = null;
    const value = window.prompt('Enter a letter (leave blank to clear):', cell.letter || '');
    if (value === null) { refreshRelated(); return; }
    cell.letter = value.trim().slice(0, 1).toLocaleUpperCase();
    refreshRelated();
  }

  function makeGrid(height, width, restore = false) {
    rows = height;
    cols = width;
    if (!restore || cells.length !== rows * cols) cells = Array.from({ length: rows * cols }, () => ({ filled: false, fillColor: '', letter: '', wallRight: false, wallBottom: false, element: null }));
    grid.replaceChildren();
    grid.style.setProperty('--rows', rows);
    grid.style.setProperty('--cols', cols);
    grid.setAttribute('aria-rowcount', rows);
    grid.setAttribute('aria-colcount', cols);
    boardSize.textContent = `${rows} × ${cols}`;
    cells.forEach((cell, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.setAttribute('role', 'gridcell');
      button.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}`);
      if (col === cols - 1) button.classList.add('last-col');
      if (row === rows - 1) button.classList.add('last-row');
      button.addEventListener('click', () => {
        if (suppressedClick && Date.now() < suppressedClick.until && suppressedClick.cells.has(button)) return;
        if (mode === 'fill') {
          if (cell.letter && selectedFill === fillColors[0].value) return;
          if (cell.filled && cell.fillColor === selectedFill) {
            cell.filled = false;
            cell.fillColor = '';
          } else {
            cell.filled = true;
            cell.fillColor = selectedFill;
          }
          refreshRelated();
        } else if (mode === 'letter') {
          if (selectedCell) {
            if (selectedCell === cell) editLetter(cell);
            else if (canHoldLetter(cell) && !cell.letter) {
              cell.letter = selectedCell.letter;
              selectedCell.letter = '';
              selectedCell = null;
              refreshRelated();
            }
          } else if (cell.letter) {
            selectedCell = cell;
            hint.textContent = 'Letter selected. Tap an empty square to move it, or tap it again to edit.';
            refreshRelated();
          } else editLetter(cell);
        }
      });
      button.addEventListener('pointerdown', event => {
        if (mode === 'wall' && event.isPrimary) {
          wallDrag = { startIndex: index, currentIndex: index, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, dragging: false };
          return;
        }
        if (mode !== 'letter' || event.pointerType === 'mouse' || !event.isPrimary || !cell.letter) return;
        touchLetterDrag = { source: cell, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, dragging: false, target: null };
      });
      button.draggable = true;
      button.addEventListener('dragstart', event => {
        if (!cell.letter || mode !== 'letter') { event.preventDefault(); return; }
        event.dataTransfer.setData('text/plain', String(index));
        event.dataTransfer.effectAllowed = 'move';
      });
      button.addEventListener('dragover', event => {
        if (mode === 'letter' && canHoldLetter(cell) && !cell.letter) event.preventDefault();
      });
      button.addEventListener('drop', event => {
        event.preventDefault();
        if (mode !== 'letter' || !canHoldLetter(cell) || cell.letter) return;
        const sourceIndex = Number(event.dataTransfer.getData('text/plain'));
        const source = cells[sourceIndex];
        if (!source || !source.letter) return;
        cell.letter = source.letter;
        source.letter = '';
        refreshRelated();
      });
      cell.element = button;
      grid.append(button);
    });
    refreshRelated();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const height = Number(document.querySelector('#height').value);
    const width = Number(document.querySelector('#width').value);
    if (!Number.isInteger(height) || !Number.isInteger(width) || height < 1 || width < 1 || height > 24 || width > 24) return;
    selectedCell = null;
    makeGrid(height, width);
  });
  buttons.forEach(button => button.addEventListener('click', () => { selectedCell = null; setMode(button.dataset.mode); refreshRelated(); }));
  document.addEventListener('pointermove', event => {
    if (wallDrag && event.pointerId === wallDrag.pointerId) {
      const distance = Math.hypot(event.clientX - wallDrag.startX, event.clientY - wallDrag.startY);
      const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('.cell');
      const target = element ? cells.find(item => item.element === element) : null;
      if (distance >= 10 && target && target.element !== cells[wallDrag.startIndex].element) wallDrag.dragging = true;
      if (wallDrag.dragging) {
        event.preventDefault();
        wallDrag.currentIndex = target ? cells.indexOf(target) : null;
        if (wallDrag.currentIndex !== null) setWallPreview(wallDrag.startIndex, wallDrag.currentIndex);
        else clearWallPreview();
      }
    }
    if (!touchLetterDrag || event.pointerId !== touchLetterDrag.pointerId) return;
    const distance = Math.hypot(event.clientX - touchLetterDrag.startX, event.clientY - touchLetterDrag.startY);
    if (!touchLetterDrag.dragging && distance < 8) return;
    touchLetterDrag.dragging = true;
    event.preventDefault();
    const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('.cell');
    const target = element ? cells.find(item => item.element === element) : null;
    const validTarget = target && target !== touchLetterDrag.source && canHoldLetter(target) && !target.letter ? target : null;
    if (touchLetterDrag.target?.element) touchLetterDrag.target.element.classList.remove('drop-target');
    touchLetterDrag.target = validTarget;
    if (validTarget) validTarget.element.classList.add('drop-target');
    touchLetterDrag.source.element.classList.toggle('drag-source', true);
  }, { passive: false });
  document.addEventListener('pointerup', event => {
    if (wallDrag && event.pointerId === wallDrag.pointerId) {
      const drag = wallDrag;
      wallDrag = null;
      clearWallPreview();
      if (drag.dragging) {
        const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('.cell');
        const target = element ? cells.find(item => item.element === element) : null;
        if (target) {
          drawWallRectangle(drag.startIndex, cells.indexOf(target));
          refreshRelated();
        }
        suppressWallClickUntil = Date.now() + 500;
      }
    }
    if (!touchLetterDrag || event.pointerId !== touchLetterDrag.pointerId) return;
    const drag = touchLetterDrag;
    touchLetterDrag = null;
    drag.source.element.classList.remove('drag-source');
    if (drag.target?.element) drag.target.element.classList.remove('drop-target');
    if (drag.dragging) {
      const element = document.elementFromPoint(event.clientX, event.clientY)?.closest('.cell');
      const target = element ? cells.find(item => item.element === element) : null;
      const finalTarget = target && target !== drag.source && canHoldLetter(target) && !target.letter ? target : null;
      if (finalTarget && drag.source.letter) {
        finalTarget.letter = drag.source.letter;
        drag.source.letter = '';
        selectedCell = null;
        refreshRelated();
      }
      suppressedClick = { cells: new Set([drag.source.element, finalTarget?.element, drag.target?.element].filter(Boolean)), until: Date.now() + 500 };
    }
  });
  document.addEventListener('pointercancel', event => {
    if (wallDrag && event.pointerId === wallDrag.pointerId) {
      clearWallPreview();
      wallDrag = null;
    }
    if (!touchLetterDrag || event.pointerId !== touchLetterDrag.pointerId) return;
    touchLetterDrag.source.element.classList.remove('drag-source');
    touchLetterDrag.target?.element?.classList.remove('drop-target');
    touchLetterDrag = null;
  });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || /input|textarea/i.test(document.activeElement?.tagName || '')) return;
    const shortcut = { '1': 'fill', '2': 'letter', '3': 'wall' }[event.key];
    if (shortcut) setMode(shortcut);
  });
  grid.addEventListener('click', event => {
    if (mode !== 'wall') return;
    if (Date.now() < suppressWallClickUntil) return;
    const cell = event.target.closest('.cell');
    if (!cell) return;
    const index = cells.findIndex(item => item.element === cell);
    const rect = cell.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const nearRight = x >= rect.width - Math.min(12, rect.width * .22) && index % cols < cols - 1;
    const nearBottom = y >= rect.height - Math.min(12, rect.height * .22) && Math.floor(index / cols) < rows - 1;
    if (nearRight && (!nearBottom || x / rect.width > y / rect.height)) cells[index].wallRight = !cells[index].wallRight;
    else if (nearBottom) cells[index].wallBottom = !cells[index].wallBottom;
    else if (index % cols > 0 && x <= Math.min(12, rect.width * .22)) cells[index - 1].wallRight = !cells[index - 1].wallRight;
    else if (Math.floor(index / cols) > 0 && y <= Math.min(12, rect.height * .22)) cells[index - cols].wallBottom = !cells[index - cols].wallBottom;
    else return;
    refreshRelated();
  });

  makeGrid(rows, cols, true);
  setMode(mode);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  if (!window.matchMedia('(display-mode: standalone)').matches && !localStorage.getItem('murdoku-install-tip-dismissed')) {
    const tip = document.querySelector('#install-tip');
    tip.hidden = false;
    tip.addEventListener('click', () => { tip.hidden = true; localStorage.setItem('murdoku-install-tip-dismissed', '1'); });
  }
})();
