# Rod Pump Field Handbook (RodBook)

[![PWA Ready](https://img.shields.io/badge/PWA-Ready-1E3A5F?style=flat-square&logo=pwa)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[![Vanilla JS](https://img.shields.io/badge/ES_Module-Vanilla_JS-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
[![Zero Build](https://img.shields.io/badge/Build-Zero_Dependencies-3E7B4F?style=flat-square)](#quick-start)
[![Offline Capable](https://img.shields.io/badge/Offline-Network--First_Cache-D9822B?style=flat-square)](#offline--pwa-features)

**Rod Pump Field Handbook (RodBook)** is a mobile-first Progressive Web Application (PWA) tailored for petroleum production engineers, rig supervisors, and field technicians working with sucker-rod pumping systems.

It combines comprehensive engineering reference tables (sucker rods, tubing, surface units, downhole tools) with four field-tested calculation engines, offering instant calculations directly in the field—even with zero cellular connectivity. 

---

## 📑 Table of Contents

- [Key Features](#-key-features)
- [Engineering Reference Catalog](#-engineering-reference-catalog)
- [Calculators & Methodology](#-calculators--methodology)
  - [1. Unseat DH Pump](#1-unseat-dh-pump-downhole-pump-load--tensile-analyzer)
  - [2. Unseat TAC](#2-unseat-tac-tubing-anchor-catcher-release-force)
  - [3. TAC Overpull (3-Method Comparison)](#3-tac-overpull-comparison)
  - [4. Field Calculators](#4-field-calculators)
- [Architecture & Data Flow](#-architecture--data-flow)
- [File Structure](#-file-structure)
- [Quick Start & Local Testing](#-quick-start--local-testing)
- [Offline & PWA Features](#-offline--pwa-features)
- [Extending & Adding Reference Pages](#-extending--adding-reference-pages)
- [Author & Contact](#-author--contact)

---

## ⚡ Key Features

* **Zero Build Step / Zero Frameworks**: Pure HTML5, modern CSS custom properties, and native ES Modules. No bundlers, compilers, or `node_modules` required.
* **100% Offline Capability**: Built-in Service Worker implements a resilient *network-first, cache-fallback, cache-as-you-go* caching strategy.
* **Dynamic, Data-Driven UI**: Rods, tubing, constants, and reference pages render dynamically from JSON specifications. Data updates propagate without altering core application code.
* **Dark / Light Theme**: Built-in toggle supporting OS preferences (`prefers-color-scheme`) with persistent `localStorage` memory and smooth CSS transitions.
* **Responsive & Touch-Optimized**: Designed for mobile field use with quick-access navigation drawer, card-based metrics, and collapsible breakdowns.

---

## 📚 Engineering Reference Catalog

The application features dedicated reference libraries for downhole and surface equipment:

| Module | Data Source | Details |
| :--- | :--- | :--- |
| **Sucker Rods** | `rods.json` | Norris D78 & N97 grades, rod body/coupling dimensions, weights, yield strengths, stretch coefficients, and K-Bar data. |
| **Tubing** | `tubing.json` | API 5CT tubing specs (2-3/8″, 2-7/8″, 3-1/2″), weights, IDs, drift diameters, capacities (`bbl/ft`), collapse/burst pressures, and stretch coefficients. |
| **Surface Unit** | `surface-unit.json` | Conventional, Mark II, and Air-Balanced geometries, stroke lengths, gear reducer torque ratings, and structural capacities. |
| **Tubing Anchor Catcher (TAC)** | `tac.json` | Operating principles, rotation settings, drag springs, shear pin ratings, and release mechanics. |
| **Seating Nipples** | `seating-nipple.json` | Profiles (API, cup-type, mechanical), drift requirements, and placement rules. |
| **Fishing Tools** | `fishing-tools.json` | Over-shots, spear tools, pin taps, box taps, and fishing jars operational parameters. |
| **Pump Depth Guidelines** | `pumpSetting-depth.json` | Intake placement considerations (above/below perfs, gas interference mitigation). |

---

## 🧮 Calculators & Methodology

### 1. Unseat DH Pump (Downhole Pump Load & Tensile Analyzer)
Analyzes multi-taper rod strings and sinker bars (K-Bars) to determine string loads, buoyed weights, and allowable overpull limits during pump unseating.
* **Inputs**: Rod tapers (size, grade, rod count), K-Bars (size, count), fluid specific gravity (SG), seating nipple depth (S.N.), and tubing size.
* **Key Outputs**:
  * Total rod string weight in air vs. fluid.
  * Buoyancy factor ($1 - 0.128 \times \text{SG}$).
  * Governing allowable tension and maximum allowable overpull under API Condition A (100%), 90%, and 80% service deratings.
  * Tubing capacity to seating nipple.

### 2. Unseat TAC (Tubing Anchor Catcher Release Force)
Calculates the net axial load required to shear pins or unseat a mechanical TAC under hydrostatic and buoyant conditions.
* **Inputs**: Tubing size, test result (`Hold` / `Leak`), fluid level/specific gravity inside tubing, annulus fluid level/SG (NLAP), TAC depth, remaining rods in well, and applied surface overpull.
* **Key Outputs**:
  * Force balance breakdown: Fluid weight ($W_{\text{fluid}}$), tubing buoyancy ($B_{\text{tub}}$), rod weight ($W_{\text{rod}}$), rod buoyancy ($B_{\text{rod}}$), and overpull.
  * Net resultant force and direction (**Stretch Tubing With** vs. **Compress Tubing With**).
  * Resulting tubing movement in inches based on tubing stretch coefficient.
  * Buoyed tubing weight and tubing internal volume to TAC depth.

### 3. TAC Overpull Comparison
Compares required pickup tension across three primary oilfield design methodologies:
1. **Baker Method**: Computes thermal expansion force ($F_{\text{thermal}}$), ballooning forces ($F_1, F_2$), and casing gas pressure effects ($F_3$).
2. **Don-Nan Method**: Evaluates piston effect, thermal contraction/expansion, buoyancy, and radial tubing ballooning under operating vs. static conditions.
3. **Weatherford (WFD) Method**: Lookups based on WFD empirical charts:
   * **Chart A**: Temperature effect ($\Delta T$).
   * **Chart B**: Operating fluid level effect.
   * **Chart C**: Initial installation fluid level effect.
* **Output**: Side-by-side comparison table detailing calculated pickup overpull for each method.

### 4. Field Calculators
* **Tubing Capacity**: Total volume in barrels (`bbl`) for any tubing size at given depth.
* **Annulus Capacity**: Annular volume between casing and tubing string, sourced from the 22-row standard casing/tubing combination matrix.
* **Pump Displacement**: Expected gross production capacity in BPD given stroke length (in), SPM, and pump diameter:
  $$\text{Displacement (BPD)} = 0.1166 \times S \times N \times D^2$$
* **Pump Intake Pressure (PIP)**: Hydrostatic pressure at intake based on water cut, fluid gradients, and Net Liquid Above Pump (NLAP).

---

## 🏛 Architecture & Data Flow

```
+-------------------------------------------------------------+
|                         index.html                          |
|  +-------------------------------------------------------+  |
|  |             Application Shell (HTML5 & CSS)           |  |
|  +-------------------------------------------------------+  |
|  |              ES Module Controller (JS)                |  |
|  |  +----------------+  +---------------+  +----------+  |  |
|  |  | Generic Engine |  | Calc Engines  |  | Theme UI |  |  |
|  |  +-------^--------+  +-------^-------+  +----------+  |  |
|  +----------|-------------------|------------------------+  |
+-------------|-------------------|---------------------------+
              |                   |
      Promise.allSettled          | Runtime Lookup
              |                   |
      +-------v-------+   +-------v-------+   +-------------------+
      |   rods.json   |   |  tubing.json  |   |   calcData.json   |
      +---------------+   +---------------+   +-------------------+
      | Norris D78    |   | API 5CT Spec  |   | Constants         |
      | Norris N97    |   | Capacities    |   | Annulus Matrix    |
      | K-Bars        |   | Stretch Coeff |   | WFD Chart Arrays  |
      +---------------+   +---------------+   +-------------------+
```

All calculation constants are centralized in `calcData.json`. If `calcData.json` is temporarily unreachable, built-in fallback defaults ensure calculations run smoothly without interruptions.

---

## 📂 File Structure

```text
rodbook/
├── index.html              # Main single-page application and module logic
├── calcData.json           # Shared constants, annulus lookup, WFD chart arrays
├── rods.json               # Sucker rod specifications & K-Bar tables
├── tubing.json             # API tubing specifications and stretch coefficients
├── surface-unit.json       # Surface pumping unit reference data
├── tac.json                # Tubing anchor catcher reference specifications
├── seating-nipple.json     # Seating nipple profiles and drift criteria
├── fishing-tools.json      # Fishing tool types, engagement & pull ratings
├── pumpSetting-depth.json  # Pump setting depth engineering guidelines
├── _template.json          # Schema documentation for new reference pages
├── manifest.json           # Web App Manifest for mobile installation
├── sw.js                   # Service worker (offline precaching & runtime cache)
├── icon-192.png            # PWA home screen icon (192x192)
├── icon-512.png            # PWA splash screen icon (512x512)
├── icon-512-maskable.png   # PWA adaptive maskable icon (512x512)
├── images/                 # Reference diagrams and schematics
├── HANDOFF.md              # Technical handoff and historical development log
└── README.md               # Documentation & project manual
```

---

## 🚀 Quick Start & Local Testing

Because modern browsers enforce CORS on `fetch()` calls over `file://`, serve the project over HTTP/HTTPS:

### Using Python 3
```bash
# Navigate to the project directory
cd rodbook

# Start a lightweight local server
python3 -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) in your browser.

### Using Node.js / npx
```bash
npx serve .
```

---

## 📱 Offline & PWA Features

### Installing on Mobile / Desktop
* **Android / Chrome / Edge**: Click the **Install** button located in the top bar, or tap **Add to Home screen** from the browser menu.
* **iOS Safari**: Tap the **Share** button (`⎋`) $\rightarrow$ tap **Add to Home Screen** (`+`).

### Service Worker Cache Strategy
* **Online**: Requests are handled via **Network-First** (`cache: 'no-store'`). Newly fetched assets are cloned into the cache immediately, ensuring instantaneous updates whenever files are updated.
* **Offline**: If network access fails, the cached assets are served transparently.

---

## 🔧 Extending & Adding Reference Pages

Adding a new reference page requires zero JavaScript modifications:

1. Open `_template.json` to inspect supported section block types:
   * `"text"`: Descriptive paragraphs and warnings.
   * `"kv"`: Key-value specification pairs.
   * `"table"`: Multi-column engineering tables with headers.
   * `"list"`: Bulleted operational checklists or rules.
2. Create your JSON file (e.g., `packer-data.json`).
3. Add the page definition to `REFERENCE_PAGES` inside `index.html`:
   ```javascript
   { id: 'packer', label: 'Packers', icon: '&#128295;', sub: 'Types & Ratings', json: 'packer-data.json' }
   ```
4. The application automatically mounts the drawer link, builds the DOM container, and renders the content upon fetch.

---

## 👤 Author & Support

**Eng. Gamal Salama**  
*Petroleum Production & Artificial Lift Engineering*  
* 📧 Email: [gamal.salama86@gmail.com](mailto:gamal.salama86@gmail.com)  
* 💬 WhatsApp: [+20 128 963 0938](https://wa.me/201289630938)

---
*Rod Pump Field Handbook — Engineered for reliable field operations.*
