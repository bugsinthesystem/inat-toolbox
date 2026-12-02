<h1>iNaturalist Photo Inspector</h1>

<p>
  A lightweight userscript that adds a compact photo inspection toolbar above the image gallery on iNaturalist observation pages across all official iNaturalist Network portals. More scripts to come later on.
</p>

<details>
  <summary>
    <strong>Fullscreen Viewer</strong>
    <br>
    <img src="https://raw.githubusercontent.com/mithiirym/inat-toolbox/main/assets/inat-photo-inspector-fullscreen.jpg" alt="iNaturalist Photo Inspector Fullscreen Viewer thumbnail" width="320">
  </summary>
  <p>
    <a href="https://raw.githubusercontent.com/mithiirym/inat-toolbox/main/assets/inat-photo-inspector-fullscreen.jpg" target="_blank" rel="noopener noreferrer" title="Open full size in a new tab">
      <img src="https://raw.githubusercontent.com/mithiirym/inat-toolbox/main/assets/inat-photo-inspector-fullscreen.jpg" alt="iNaturalist Photo Inspector Fullscreen Viewer (full size)">
    </a>
  </p>
</details>

<details>
  <summary>
    <strong>Macro Loupe</strong>
    <br>
    <img src="https://raw.githubusercontent.com/mithiirym/inat-toolbox/refs/heads/main/assets/inat-photo-inspector-loupe.jpg" alt="iNaturalist Photo Inspector Macro Loupe thumbnail" width="320">
  </summary>
  <p>
    <a href="https://raw.githubusercontent.com/mithiirym/inat-toolbox/refs/heads/main/assets/inat-photo-inspector-loupe.jpg" target="_blank" rel="noopener noreferrer" title="Open full size in a new tab">
      <img src="https://raw.githubusercontent.com/mithiirym/inat-toolbox/refs/heads/main/assets/inat-photo-inspector-loupe.jpg" alt="iNaturalist Photo Inspector Macro Loupe (full size)">
    </a>
  </p>
</details>

<h2>Features</h2>
<ul>
  <li><strong>Macro Loupe (<code>🔍</code>):</strong> Hover over an observation photo for a circular magnifying glass with a center crosshair. Automatically loads the full-resolution original image, stays aligned with rotated photos, and zooms from <code>2x</code> to <code>12x</code> using your scroll wheel.</li>
  <li><strong>Zoom Presets (<code>4x</code>):</strong> Click to cycle the default loupe magnification (<code>2x</code>, <code>4x</code>, <code>6x</code>, <code>8x</code>). Saved locally and synced across tabs.</li>
  <li><strong>Fullscreen Viewer (<code>⤢</code>):</strong> Opens the full-resolution photo with cursor-focused zoom (<code>0.5x</code>–<code>15x</code>), click-and-drag panning, multi-photo switching, 90° rotation, <strong>Exposure / Contrast / Saturation</strong> sliders, a one-click <strong>Shadow Boost</strong> preset, and a link to open the original image.</li>
  <li><strong>Photo Rotation (<code>↻</code>):</strong> Rotates the active photo 90° clockwise right on the page. Both the loupe and fullscreen viewer match the rotated angle.</li>
  <li><strong>Light &amp; Dark Theme (<code>☾</code> / <code>☀</code>):</strong> Defaults to Light theme with a one-click toggle for Dark mode. Saved locally and synced across tabs.</li>
</ul>

<h2>Installation</h2>
<p>
  You will need a userscript manager in your browser. I recommend the free, open-source
  <a href="https://violentmonkey.github.io/">Violentmonkey</a> (Greasemonkey, Tampermonkey, and similar managers also work).
</p>
<ol>
  <li>Install <a href="https://violentmonkey.github.io/">Violentmonkey</a> for your browser.</li>
  <li>Install the script via the raw <code>.user.js</code> file in this repository.</li>
  <li>Open any numeric iNaturalist observation page (<code>/observations/&lt;id&gt;</code>) to see the toolbar above the photo.</li>
</ol>

<h2>Controls &amp; Hotkeys</h2>
<p><em>Keyboard shortcuts are automatically disabled while typing in text fields.</em></p>

<h3>Observation Page</h3>
<table>
  <thead>
    <tr>
      <th>Input</th>
      <th>Action</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><kbd>Z</kbd></td>
      <td>Toggle Macro Loupe (overrides iNaturalist's built-in shortcut)</td>
    </tr>
    <tr>
      <td><kbd>F</kbd></td>
      <td>Open Fullscreen Viewer</td>
    </tr>
    <tr>
      <td><kbd>Scroll Wheel</kbd></td>
      <td>Adjust Loupe magnification (<code>2x</code>–<code>12x</code>) while hovering</td>
    </tr>
    <tr>
      <td><kbd>Esc</kbd></td>
      <td>Turn off Macro Loupe</td>
    </tr>
  </tbody>
</table>

<h3>Fullscreen Viewer</h3>
<table>
  <thead>
    <tr>
      <th>Input</th>
      <th>Action</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><kbd>Scroll Wheel</kbd></td>
      <td>Zoom in/out toward the mouse cursor (<code>0.5x</code>–<code>15x</code>)</td>
    </tr>
    <tr>
      <td><kbd>Double-Click</kbd></td>
      <td>Zoom <code>3x</code> onto the clicked spot (or reset if already zoomed)</td>
    </tr>
    <tr>
      <td><kbd>Click &amp; Drag</kbd></td>
      <td>Pan around the zoomed image</td>
    </tr>
    <tr>
      <td><kbd>+</kbd> / <kbd>-</kbd></td>
      <td>Zoom in / out</td>
    </tr>
    <tr>
      <td><kbd>←</kbd> / <kbd>→</kbd></td>
      <td>Previous / next photo in the observation</td>
    </tr>
    <tr>
      <td><kbd>R</kbd></td>
      <td>Rotate photo 90° clockwise</td>
    </tr>
    <tr>
      <td><kbd>0</kbd></td>
      <td>Reset zoom, pan, rotation, and sliders</td>
    </tr>
    <tr>
      <td><kbd>Esc</kbd> or <kbd>F</kbd></td>
      <td>Close viewer</td>
    </tr>
  </tbody>
</table>

<h2>Privacy &amp; Compatibility</h2>
<p>
  Runs entirely locally with <code>@grant none</code> and collects no user data—<code>localStorage</code> is only used to remember your default zoom level and theme preference. Supports all official iNaturalist Network sites (<code>inaturalist.org</code>, regional subdomains, <code>.ca</code>, <code>.nz</code>, <code>.se</code>, <code>.lu</code>, <code>ala.org.au</code>, <code>laji.fi</code>, <code>mma.gob.cl</code>, <code>argentinat.org</code>, <code>biodiversity4all.org</code>, and <code>naturalista.uy</code>).
</p>
