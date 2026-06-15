# Organic Chemistry Reactions Whiteboard Walkthrough

This web application parses and renders all organic chemistry reactions from `organic_reactions_by_chapter.md`. It translates text-based equations into visual diagrams resembling a physical classroom whiteboard.

![Organic Chemistry Reactions Board](screenshot.png)

---

## 🌟 Key Features

1. **Clean Whiteboard Aesthetics**:
   - Clean white background with a subtle dotted grid overlay.
   - Clean solid card borders and card outlines (free of wavy border artifacts or card tilts).
   - Handwriting fonts (`Architects Daughter`) for equations, coefficients, and arrow reagents.
   - Legible sans-serif font (`Outfit`, bold) for reaction names to ensure maximum readability and clarity.
   - No emojis anywhere on the page (no ⌬, 🔍, ∅, etc.) to keep a clean, premium visual identity.

2. **Chapter Filtering (No Scrolling)**:
   - Selecting a chapter in the sidebar immediately filters the whiteboard to display **only** that chapter.
   - This prevents scrolling or leaking into subsequent chapters (e.g. selecting "Hydrocarbons" restricts the page view strictly to Hydrocarbons).

3. **Expandable & Contractable Sidebar**:
   - The left sidebar can be collapsed to full-screen view using the toggle button (`◂`) in the sidebar header.
   - A minimalist expand button (`▸ Sidebar`) appears in the top-left of the whiteboard header to restore the sidebar at any time.

4. **Header Search Bar**:
   - The search box has been moved to the top-right of the whiteboard header, allowing quick queries by name, formula, or reagent while leaving the sidebar clean.

5. **Dynamic Aromatic Ring Rendering**:
   - Benzene and its derivatives (`phenol`, `toluene`, `aniline`, etc.) are detected and rendered as SVG chemical structures (Robinson circle projection).
   - Side chains/substituents are placed at correct angles ($1$ to $6$ positions) and connected with neat bond lines.

6. **Smart Formula Formatting**:
   - Non-aromatic compounds (e.g. `CH3Cl`, `H2O`) are formatted as clean text with automatic subscript parsing.

7. **Zoom Modal**:
   - Clicking any reaction card displays a fullscreen classroom display of the reaction.

---

## 📁 Codebase Files

- **`index.html`**: Structures the dashboard layout (expandable Sidebar, Whiteboard Header with Search, Surface, and Zoom Modal).
- **`style.css`**: Controls layout structure, sidebar transitions, grid pattern, cards, and text styles.
- **`app.js`**: Core client-side JavaScript. Handles the chemistry drawing engine, sidebar collapse state, chapter filtering, and modal triggers.
- **`reactions_data.js`**: Pre-compiled JSON database of all 202 reactions.

---

## ⚡ How to Run

1. Open a terminal in the folder:
   ```powershell
   python -m http.server 8000
   ```
2. Open your browser and navigate to:
   ```
   http://localhost:8000/
   ```

---
The server is currently running in the background on port **8000**. You can navigate to `http://localhost:8000/` in your browser to view it immediately!
