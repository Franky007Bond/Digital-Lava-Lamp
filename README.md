# Digital Lava Lamp

A cozy single-page Flask app that renders a premium retro lava lamp on an HTML5 canvas using an offscreen metaball field buffer, richer gradients, layered glass effects, and slow organic motion.

## Features

- Flask backend with a simple single-route setup
- Offscreen-buffer metaball rendering for smoother, more efficient blob blending
- Richer warm themes: Classic Amber, Sunset Red, Golden Glow, and Ember Bloom
- Motion presets for different lava personalities
- Ambient drone toggle for a fuller cozy experience
- Glass distortion, bloom, and floating particle details
- Local persistence for control settings with `localStorage`
- Responsive layout with a centered lamp and polished panel styling
- Clean project structure for quick local setup

## Tech Stack

- Python
- Flask
- HTML5
- CSS3
- Vanilla JavaScript
- HTML5 Canvas

## How to Run Locally

1. Create and activate a virtual environment.
2. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

3. Start the app:

   ```bash
   python app.py
   ```

4. Open `http://127.0.0.1:5000` in your browser.

## Testing

Run the Flask smoke test with:

```bash
pytest
```

There is also an optional Playwright scaffold for browser-level smoke checks.

1. Install the Node dependencies:

   ```bash
   npm install
   ```

2. In one terminal, start Flask:

   ```bash
   python app.py
   ```

3. In another terminal, run the browser smoke test:

   ```bash
   npx playwright test
   ```

## Project Structure

```text
Digital-Lava-Lamp/
├── app.py
├── package.json
├── playwright.config.js
├── requirements.txt
├── README.md
├── e2e/
│   └── app.spec.js
├── static/
│   ├── script.js
│   └── style.css
├── tests/
│   └── test_app.py
└── templates/
    └── index.html
```

## Possible Future Improvements

- Marching-squares contour rendering for even cleaner wax silhouettes
- Theme-specific ambient soundscapes or subtle crackle layers
- Optional fullscreen gallery mode for installation-style presentation
- Small accessibility presets for reduced motion or higher contrast
