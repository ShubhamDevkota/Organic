// Constants and Global State
const arrowRegex = /--(.*?)-->/;
const simpleArrowRegex = /->/;

// Benzene substituent mapping
const AROMATIC_MAPPING = {
  'C6H6': { name: 'Benzene', substituents: {} },
  'C6H5COONa': { name: 'Sodium benzoate', substituents: { 1: 'COONa' } },
  'C6H5OH': { name: 'Phenol', substituents: { 1: 'OH' } },
  'C6H5N2Cl': { name: 'Benzene diazonium chloride', substituents: { 1: 'N2Cl' } },
  'C6H5N2+Cl-': { name: 'Benzene diazonium chloride', substituents: { 1: 'N2+Cl-' } },
  'C6H5N2+Cl−': { name: 'Benzene diazonium chloride', substituents: { 1: 'N2+Cl-' } },
  'C6H5SO3H': { name: 'Benzene sulphonic acid', substituents: { 1: 'SO3H' } },
  'C6H5X': { name: 'Aryl halide', substituents: { 1: 'X' } },
  'C6H5Cl': { name: 'Chlorobenzene', substituents: { 1: 'Cl' } },
  'C6H5CH3': { name: 'Toluene', substituents: { 1: 'CH3' } },
  'C6H5COCH3': { name: 'Acetophenone', substituents: { 1: 'COCH3' } },
  'C6H5CHO': { name: 'Benzaldehyde', substituents: { 1: 'CHO' } },
  'C6H5MgBr': { name: 'Phenyl magnesium bromide', substituents: { 1: 'MgBr' } },
  'C6H5NH2': { name: 'Aniline', substituents: { 1: 'NH2' } },
  'C6H5NHCOCH3': { name: 'Acetanilide', substituents: { 1: 'NHCOCH3' } },
  '2,4,6-tribromophenol': { name: '2,4,6-tribromophenol', substituents: { 1: 'OH', 2: 'Br', 4: 'Br', 6: 'Br' } },
  'o-bromophenol': { name: 'o-bromophenol', substituents: { 1: 'OH', 2: 'Br' } },
  'p-bromophenol': { name: 'p-bromophenol', substituents: { 1: 'OH', 4: 'Br' } },
  'o-nitrophenol': { name: 'o-nitrophenol', substituents: { 1: 'OH', 2: 'NO2' } },
  'p-nitrophenol': { name: 'p-nitrophenol', substituents: { 1: 'OH', 4: 'NO2' } },
  '2,4,6-trinitrophenol': { name: 'Picric acid', substituents: { 1: 'OH', 2: 'NO2', 4: 'NO2', 6: 'NO2' } },
  '2,4,6-trinitrophenol(picricacid)': { name: 'Picric acid', substituents: { 1: 'OH', 2: 'NO2', 4: 'NO2', 6: 'NO2' } },
  'picricacid': { name: 'Picric acid', substituents: { 1: 'OH', 2: 'NO2', 4: 'NO2', 6: 'NO2' } },
  'o-hydroxybenzenesulphonicacid': { name: 'o-hydroxybenzene sulphonic acid', substituents: { 1: 'OH', 2: 'SO3H' } },
  'p-hydroxybenzenesulphonicacid': { name: 'p-hydroxybenzene sulphonic acid', substituents: { 1: 'OH', 4: 'SO3H' } },
  'o-hydroxybenzoicacid(salicylicacid)': { name: 'Salicylic acid', substituents: { 1: 'OH', 2: 'COOH' } },
  'salicylicacid': { name: 'Salicylic acid', substituents: { 1: 'OH', 2: 'COOH' } },
  'salicylaldehyde': { name: 'Salicylaldehyde', substituents: { 1: 'OH', 2: 'CHO' } },
  'Sodiumsalicylate': { name: 'Sodium salicylate', substituents: { 1: 'OH', 2: 'COONa' } },
  'C6H5N2+': { name: 'Benzene diazonium ion', substituents: { 1: 'N2+' } },
  'p-hydroxyazobenzene': { name: 'p-hydroxyazobenzene', substituents: { 1: 'N=N-C6H5', 4: 'OH' } },
  'C6H5-N=N-C6H4-OH': { name: 'p-hydroxyazobenzene', substituents: { 1: 'N=N-C6H5', 4: 'OH' } },
  'C6H5CH=N-C2H5': { name: "Schiff's base", substituents: { 1: 'CH=N-C2H5' } },
  'C6H5CH=N–C2H5': { name: "Schiff's base", substituents: { 1: 'CH=N-C2H5' } },
  'C6H5NHCOCH3': { name: 'Acetanilide', substituents: { 1: 'NHCOCH3' } }
};

// Add hardcoded correction note to Chapter 6, Subchapter 6.3, reaction 5
try {
  const ch6 = reactionsDatabase.chapters.find(c => c.title.includes('6.'));
  if (ch6) {
    const sub63 = ch6.subchapters.find(s => s.title.includes('6.3'));
    if (sub63) {
      const rx5 = sub63.reactions.find(r => r.no === '5');
      if (rx5) {
        rx5.note = "Correction: the textbook photo points the preparation chart toward ethylamine, but Hofmann bromamide shortens the carbon chain by one carbon. Therefore ethanamide gives methylamine; propanamide would give ethylamine.";
      }
    }
  }
} catch (e) {
  console.warn("Could not apply correction note dynamically:", e);
}

// Global Filter State
let searchQuery = "";
let activeChapterIndex = -1; // -1 means All Chapters

// Initialize the Application
document.addEventListener("DOMContentLoaded", () => {
  preprocessDatabase();
  renderSidebar();
  renderWhiteboard();
  setupEventListeners();
  setupScrollSpy();
});

// Cache aromaticity flag on each reaction to make filtering faster
function preprocessDatabase() {
  let totalReactions = 0;
  let totalAromatic = 0;

  reactionsDatabase.chapters.forEach(chapter => {
    chapter.subchapters.forEach(sub => {
      sub.reactions.forEach(reaction => {
        totalReactions++;
        
        // Split equation by steps (semicolons)
        const steps = reaction.equation.split(';').map(s => s.trim());
        let hasAromatic = false;
        
        steps.forEach(step => {
          let reactantsStr = '';
          let productsStr = '';
          
          if (arrowRegex.test(step)) {
            const parts = step.split(arrowRegex);
            reactantsStr = parts[0].trim();
            productsStr = parts[2].trim();
          } else if (simpleArrowRegex.test(step)) {
            const parts = step.split(simpleArrowRegex);
            reactantsStr = parts[0].trim();
            productsStr = parts[1].trim();
          } else {
            reactantsStr = step.trim();
          }
          
          const checkAromatic = (formula) => {
            if (!formula) return false;
            const clean = formula.replace(/\s/g, '');
            return !!(AROMATIC_MAPPING[clean] || AROMATIC_MAPPING[formula]);
          };
          
          // Check reactants
          reactantsStr.split(/\s+\+\s+/).forEach(p => {
            const { formula: rest } = extractCoefficient(p);
            const { formula } = parseCompound(rest);
            if (checkAromatic(formula)) hasAromatic = true;
          });
          
          // Check products
          productsStr.split(/\s+\+\s+/).forEach(p => {
            const { formula: rest } = extractCoefficient(p);
            const { formula } = parseCompound(rest);
            if (checkAromatic(formula)) hasAromatic = true;
          });
        });
        
        reaction.isAromatic = hasAromatic;
        if (hasAromatic) totalAromatic++;
      });
    });
  });

  // Set stats in sidebar
  document.getElementById("stat-total-reactions").textContent = totalReactions;
  document.getElementById("stat-aromatic-reactions").textContent = totalAromatic;
}

// Text Formatting Utilities
function formatChemicalFormulaHTML(str) {
  if (!str) return '';
  // Convert numbers to subscripts
  let formatted = str.replace(/(\d+)/g, '<sub>$1</sub>');
  
  // Convert charges (+, -) to superscripts
  formatted = formatted.replace(/\+/g, '<sup>+</sup>');
  formatted = formatted.replace(/\−/g, '<sup>−</sup>');
  formatted = formatted.replace(/\-/g, '<sup>−</sup>');
  
  // Preserve organic arrows or bonds
  return formatted;
}

function extractCoefficient(formulaStr) {
  let coefficient = '';
  let rest = formulaStr.trim();
  
  // Matches "2 ", "2", "1/2 ", "1/2" etc. at start of chemical formulas
  const coeffRegex = /^(\d+|1\/2)\s*([A-Z\(\[\u2308-\u230B].*)$/;
  const match = formulaStr.match(coeffRegex);
  if (match) {
    coefficient = match[1];
    rest = match[2];
  }
  return { coefficient, formula: rest };
}

function parseCompound(term) {
  term = term.trim();
  // Matches "Formula (Label)"
  const parenRegex = /^([^(]+)\(([^)]+)\)$/;
  let formula = term;
  let label = '';
  
  const match = term.match(parenRegex);
  if (match) {
    formula = match[1].trim();
    label = match[2].trim();
  }
  
  return { formula, label };
}

// SVG Drawing Functions
function generateBenzeneSVG(substituents) {
  let lines = [];
  let labels = [];
  
  for (let pos in substituents) {
    const group = substituents[pos];
    if (!group) continue;
    
    const formattedGroup = formatChemicalFormulaHTML(group);
    
    let x1, y1, x2, y2;
    let labelX, labelY, labelWidth, labelHeight, textAlign;
    
    // Substituent drawing geometry around center (100, 75)
    switch (parseInt(pos)) {
      case 1: // Top
        x1 = 100; y1 = 45; x2 = 100; y2 = 30;
        labelX = 50; labelY = 0; labelWidth = 100; labelHeight = 30; textAlign = 'center';
        break;
      case 2: // Top-Right
        x1 = 126; y1 = 60; x2 = 139; y2 = 52.5;
        labelX = 141; labelY = 37.5; labelWidth = 55; labelHeight = 30; textAlign = 'left';
        break;
      case 3: // Bottom-Right
        x1 = 126; y1 = 90; x2 = 139; y2 = 97.5;
        labelX = 141; labelY = 82.5; labelWidth = 55; labelHeight = 30; textAlign = 'left';
        break;
      case 4: // Bottom
        x1 = 100; y1 = 105; x2 = 100; y2 = 120;
        labelX = 50; labelY = 120; labelWidth = 100; labelHeight = 30; textAlign = 'center';
        break;
      case 5: // Bottom-Left
        x1 = 74; y1 = 90; x2 = 61; y2 = 97.5;
        labelX = 4; labelY = 82.5; labelWidth = 55; labelHeight = 30; textAlign = 'right';
        break;
      case 6: // Top-Left
        x1 = 74; y1 = 60; x2 = 61; y2 = 52.5;
        labelX = 4; labelY = 37.5; labelWidth = 55; labelHeight = 30; textAlign = 'right';
        break;
    }
    
    lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />`);
    labels.push(`
      <foreignObject x="${labelX}" y="${labelY}" width="${labelWidth}" height="${labelHeight}">
        <div xmlns="http://www.w3.org/1999/xhtml" class="substituent-text" style="text-align: ${textAlign};">
          ${formattedGroup}
        </div>
      </foreignObject>
    `);
  }
  
  return `
    <svg class="benzene-svg" width="200" height="150" viewBox="0 0 200 150">
      <!-- Aromatic Hexagon -->
      <polygon points="100,45 126,60 126,90 100,105 74,90 74,60" fill="none" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      <!-- Delocalized pi ring -->
      <circle cx="100" cy="75" r="18" fill="none" stroke="var(--marker-color)" stroke-width="2" stroke-dasharray="4,3" />
      <!-- Substituent bonds -->
      ${lines.join('\n')}
      <!-- Substituent groups -->
      ${labels.join('\n')}
    </svg>
  `;
}

function renderArrowHTML(reagent) {
  if (!reagent) {
    return `
      <div class="arrow-container">
        <svg class="arrow-svg" width="100" height="60" viewBox="0 0 100 60">
          <line x1="5" y1="35" x2="90" y2="35" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />
          <line x1="90" y1="35" x2="80" y2="29" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />
          <line x1="90" y1="35" x2="80" y2="41" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />
        </svg>
      </div>
    `;
  }
  
  const formattedReagent = formatChemicalFormulaHTML(reagent);
  // Width scales with length of the reagent string to prevent clipping
  const width = Math.max(120, reagent.length * 8 + 40);
  
  return `
    <div class="arrow-container">
      <svg class="arrow-svg" width="${width}" height="60" viewBox="0 0 ${width} 60">
        <foreignObject x="0" y="2" width="${width}" height="28">
          <div xmlns="http://www.w3.org/1999/xhtml" class="arrow-text" style="text-align: center; color: var(--marker-color);">
            ${formattedReagent}
          </div>
        </foreignObject>
        <line x1="10" y1="35" x2="${width - 10}" y2="35" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />
        <line x1="${width - 10}" y1="35" x2="${width - 20}" y2="29" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />
        <line x1="${width - 10}" y1="35" x2="${width - 20}" y2="41" stroke="var(--marker-color)" stroke-width="2.5" stroke-linecap="round" />
      </svg>
    </div>
  `;
}

function renderCompoundHTML(comp) {
  const { coefficient, formula, label } = comp;
  
  // Lookup formula
  const cleanFormula = formula.replace(/\s/g, '');
  const aromatic = AROMATIC_MAPPING[cleanFormula] || AROMATIC_MAPPING[formula];
  
  let structureHTML = '';
  let displayLabel = label;
  
  if (aromatic) {
    structureHTML = generateBenzeneSVG(aromatic.substituents);
    if (!displayLabel) {
      displayLabel = aromatic.name;
    }
  } else {
    const formattedFormula = formatChemicalFormulaHTML(formula);
    structureHTML = `<div class="formula-text">${formattedFormula}</div>`;
  }
  
  const coeffHTML = coefficient ? `<span class="coefficient">${coefficient}</span>` : '';
  const labelHTML = displayLabel ? `<div class="compound-label">${displayLabel}</div>` : '';
  
  return `
    <div class="compound-wrapper">
      <div class="compound-body">
        ${coeffHTML}
        <div class="structure-container">
          ${structureHTML}
        </div>
      </div>
      ${labelHTML}
    </div>
  `;
}

function renderCompoundsListHTML(compounds) {
  return compounds.map((comp, idx) => {
    const html = renderCompoundHTML(comp);
    if (idx < compounds.length - 1) {
      return html + '<span class="equation-plus">+</span>';
    }
    return html;
  }).join('');
}

function renderSingleEquation(eq) {
  let reactantsStr = '';
  let reagentStr = '';
  let productsStr = '';
  
  if (arrowRegex.test(eq)) {
    const match = eq.match(arrowRegex);
    reagentStr = match[1].trim();
    const parts = eq.split(arrowRegex);
    reactantsStr = parts[0].trim();
    productsStr = parts[2].trim();
  } else if (simpleArrowRegex.test(eq)) {
    const parts = eq.split(simpleArrowRegex);
    reactantsStr = parts[0].trim();
    productsStr = parts[1].trim();
  } else {
    reactantsStr = eq.trim();
  }
  
  const reactants = parseCompoundsList(reactantsStr);
  const products = parseCompoundsList(productsStr);
  
  const reactantsHTML = renderCompoundsListHTML(reactants);
  const arrowHTML = renderArrowHTML(reagentStr);
  const productsHTML = renderCompoundsListHTML(products);
  
  return `
    <div class="reaction-equation-container">
      ${reactantsHTML}
      ${arrowHTML}
      ${productsHTML}
    </div>
  `;
}

function parseCompoundsList(str) {
  if (!str) return [];
  return str.split(/\s+\+\s+/).map(part => {
    const { coefficient, formula: rest } = extractCoefficient(part);
    const { formula, label } = parseCompound(rest);
    return { coefficient, formula, label };
  });
}

function parseAndRenderEquation(equationStr) {
  const steps = equationStr.split(';').map(s => s.trim());
  return steps.map(step => renderSingleEquation(step)).join('<div style="height: 12px;"></div>');
}

// Sidebar Render
function renderSidebar() {
  const list = document.getElementById("chapters-list");
  list.innerHTML = "";
  
  // All Chapters option
  const allItem = document.createElement("li");
  allItem.className = `chapter-item ${activeChapterIndex === -1 ? 'active' : ''}`;
  allItem.textContent = "All Chapters";
  allItem.addEventListener("click", () => {
    activeChapterIndex = -1;
    updateActiveSidebar();
    document.getElementById("active-chapter-name").textContent = "All Chapters";
    renderWhiteboard();
    document.getElementById("whiteboard-surface").scrollTo({ top: 0 });
  });
  list.appendChild(allItem);
  
  reactionsDatabase.chapters.forEach((chapter, idx) => {
    const item = document.createElement("li");
    item.className = `chapter-item ${activeChapterIndex === idx ? 'active' : ''}`;
    item.textContent = chapter.title;
    item.title = chapter.title;
    item.addEventListener("click", () => {
      activeChapterIndex = idx;
      updateActiveSidebar();
      document.getElementById("active-chapter-name").textContent = chapter.title;
      renderWhiteboard();
      document.getElementById("whiteboard-surface").scrollTo({ top: 0 });
    });
    list.appendChild(item);
  });
}

function updateActiveSidebar() {
  const items = document.querySelectorAll("#chapters-list .chapter-item");
  items.forEach((item, idx) => {
    // Offset by 1 because index 0 is "All Chapters"
    if (activeChapterIndex === -1) {
      if (idx === 0) item.classList.add("active");
      else item.classList.remove("active");
    } else {
      if (idx === activeChapterIndex + 1) item.classList.add("active");
      else item.classList.remove("active");
    }
  });
}

// Main Whiteboard Render
function renderWhiteboard() {
  const container = document.getElementById("reactions-container");
  container.innerHTML = "";
  
  let visibleReactionCount = 0;
  
  reactionsDatabase.chapters.forEach((chapter, cIdx) => {
    // If a specific chapter is active, skip all other chapters to prevent scrolling/showing them
    if (activeChapterIndex !== -1 && activeChapterIndex !== cIdx) {
      return;
    }
    
    let chapterHasVisibleReactions = false;
    
    // Create Chapter Section
    const chapterSection = document.createElement("div");
    chapterSection.className = "whiteboard-chapter-group";
    chapterSection.id = `chapter-section-${cIdx}`;
    
    // Subchapters list
    chapter.subchapters.forEach((subchapter, sIdx) => {
      // Filter reactions within subchapter
      const filteredReactions = subchapter.reactions.filter(rx => {
        // Search query filter
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchesName = rx.name.toLowerCase().includes(q);
          const matchesEq = rx.equation.toLowerCase().includes(q);
          const matchesSec = rx.section ? rx.section.toLowerCase().includes(q) : false;
          return matchesName || matchesEq || matchesSec;
        }
        
        return true;
      });
      
      if (filteredReactions.length > 0) {
        chapterHasVisibleReactions = true;
        visibleReactionCount += filteredReactions.length;
        
        // Subchapter Header
        const subSec = document.createElement("div");
        subSec.className = "whiteboard-section";
        
        // Construct Title with hierarchy
        let subTitleText = subchapter.title;
        if (subchapter.reactions[0] && subchapter.reactions[0].section) {
          subTitleText += ` - ${subchapter.reactions[0].section}`;
        }
        
        subSec.innerHTML = `<h3 class="whiteboard-section-title">${subTitleText}</h3>`;
        chapterSection.appendChild(subSec);
        
        // Append Reaction cards
        filteredReactions.forEach(rx => {
          const card = createReactionCard(rx, chapter.title, subchapter.title);
          chapterSection.appendChild(card);
        });
      }
    });
    
    if (chapterHasVisibleReactions) {
      container.appendChild(chapterSection);
    }
  });
  
  // Show / Hide Empty state
  const noResults = document.getElementById("no-results");
  if (visibleReactionCount === 0) {
    noResults.classList.remove("hidden");
  } else {
    noResults.classList.add("hidden");
  }
}

function createReactionCard(rx, chapterTitle, subchapterTitle) {
  const card = document.createElement("div");
  card.className = "reaction-card";
  
  const badgHTML = rx.isAromatic ? `<span class="reaction-badge">Aromatic</span>` : '';
  const noteHTML = rx.note ? `<div class="correction-note"><strong>Note:</strong> ${rx.note}</div>` : '';
  
  card.innerHTML = `
    <div class="card-header">
      <span class="reaction-meta">${chapterTitle} &gt; ${subchapterTitle}</span>
      ${badgHTML}
    </div>
    <div class="reaction-title">Rx ${rx.no}: ${rx.name}</div>
    ${parseAndRenderEquation(rx.equation)}
    ${noteHTML}
  `;
  
  // Click on card to open zoom-in modal
  card.addEventListener("click", () => {
    openZoomModal(rx, chapterTitle, subchapterTitle);
  });
  
  return card;
}

// Zoom Modal Actions
function openZoomModal(rx, chapterTitle, subchapterTitle) {
  const modal = document.getElementById("zoom-modal");
  const modalBody = document.getElementById("modal-body-content");
  
  const badgHTML = rx.isAromatic ? `<span class="reaction-badge">Aromatic</span>` : '';
  const noteHTML = rx.note ? `<div class="correction-note"><strong>Note:</strong> ${rx.note}</div>` : '';
  
  modalBody.innerHTML = `
    <div class="card-header">
      <span class="reaction-meta" style="font-size: 14px;">${chapterTitle} &gt; ${subchapterTitle}</span>
      ${badgHTML}
    </div>
    <div class="reaction-title" style="font-size: 32px; border-bottom: 2px dashed rgba(0,0,0,0.1); padding-bottom: 12px;">Rx ${rx.no}: ${rx.name}</div>
    <div class="zoom-equation-wrapper" style="overflow-x: auto; padding: 20px 0;">
      ${parseAndRenderEquation(rx.equation)}
    </div>
    ${noteHTML}
  `;
  
  modal.classList.remove("hidden");
}

function closeZoomModal() {
  const modal = document.getElementById("zoom-modal");
  modal.classList.add("hidden");
}

// Event Listeners
function setupEventListeners() {
  // Search box listener
  const searchInput = document.getElementById("search-input");
  const clearSearchBtn = document.getElementById("clear-search-btn");
  
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (searchQuery) {
      clearSearchBtn.classList.add("visible");
    } else {
      clearSearchBtn.classList.remove("visible");
    }
    renderWhiteboard();
  });
  
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    clearSearchBtn.classList.remove("visible");
    renderWhiteboard();
    searchInput.focus();
  });
  
  // Sidebar Expand / Collapse Toggle Event Listeners
  const sidebar = document.getElementById("sidebar");
  const collapseBtn = document.getElementById("sidebar-collapse-btn");
  const expandBtn = document.getElementById("sidebar-expand-btn");
  
  if (collapseBtn && expandBtn && sidebar) {
    collapseBtn.addEventListener("click", () => {
      sidebar.classList.add("collapsed");
      expandBtn.classList.remove("hidden");
    });
    
    expandBtn.addEventListener("click", () => {
      sidebar.classList.remove("collapsed");
      expandBtn.classList.add("hidden");
    });
  }
  
  // Zoom Modal close listeners
  document.getElementById("modal-close").addEventListener("click", closeZoomModal);
  document.getElementById("modal-overlay").addEventListener("click", closeZoomModal);
  
  // Escape key closes modal
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeZoomModal();
    }
  });
}

// Scroll Spy implementation
function setupScrollSpy() {
  const surface = document.getElementById("whiteboard-surface");
  
  // Listen to scrolling on the whiteboard surface
  surface.addEventListener("scroll", () => {
    if (searchQuery !== "") return; // Skip scroll spy when searching
    
    const chapters = document.querySelectorAll(".whiteboard-chapter-group");
    let currentActiveIdx = -1;
    
    chapters.forEach((chapter, idx) => {
      const rect = chapter.getBoundingClientRect();
      const parentRect = surface.getBoundingClientRect();
      
      // Check if the chapter header is in the upper part of the viewport
      if (rect.top - parentRect.top <= 120) {
        currentActiveIdx = idx;
      }
    });
    
    // Update active state in sidebar if index changed
    if (currentActiveIdx !== activeChapterIndex) {
      activeChapterIndex = currentActiveIdx;
      updateActiveSidebar();
      
      const chapterTitle = currentActiveIdx === -1 
        ? "All Chapters" 
        : reactionsDatabase.chapters[currentActiveIdx].title;
      document.getElementById("active-chapter-name").textContent = chapterTitle;
    }
  });
}
