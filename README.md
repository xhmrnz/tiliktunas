<p align="center">
  <img src="docs/images/tiliktunas.svg" width="88" height="88" alt="TilikTunas logo">
</p>

<h1 align="center">TilikTunas</h1>

<p align="center">
  <strong>Watch it grow, one leaf at a time.</strong>
</p>

<p align="center">
  A plant scanner and growth journal that runs in your browser.
</p>

<p align="center">
  <a href="https://projects.xhmrnz.me/tiliktunas/"><strong>Open TilikTunas ↗</strong></a>
</p>

<p align="center">
  <a href="https://github.com/xhmrnz/tiliktunas/archive/refs/heads/main.zip"><img src="docs/images/badges/download.svg" alt="Download the source code as a ZIP"></a>
  <a href="package.json"><img src="docs/images/badges/version.svg" alt="Version v1.6.0"></a>
  <a href="#getting-started"><img src="docs/images/badges/node.svg" alt="Node.js 22.13 or later"></a>
  <a href="#testing-and-documentation"><img src="docs/images/badges/tests.svg" alt="122 Node.js tests passed"></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.id.md">Bahasa Indonesia</a>
</p>

![TilikTunas home screen with the scanner, photo sources, and sample plants](docs/images/scanner-dark.png)

<p align="center">
  <a href="#getting-started">Get started</a> ·
  <a href="#features">Features</a> ·
  <a href="#technology">Technology</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#research-and-methods">Research</a> ·
  <a href="docs/panduan-teknis.md">Technical guide (ID)</a>
</p>

TilikTunas helps you follow **the same plant** from its first photo to harvest. A single photo with a size reference lets you measure canopy area. Take more photos over time to track growth. If you have weighed other plants, you can also use those measurements to estimate fresh weight.

Lettuce is the first test crop. Measurements and predictions still need field validation for each crop, camera setup, and weighing procedure.

## Getting started

Open [projects.xhmrnz.me/tiliktunas](https://projects.xhmrnz.me/tiliktunas/) on a computer or phone. There is nothing to install. Everything works there, including species identification.

Use the **globe** in the top bar to switch from Bahasa Indonesia to **English**. The adjacent **Theme** menu offers **System**, **Light**, and **Dark**. System follows your device. A theme change takes effect immediately. Switching languages reloads the page, so save any unfinished scan first. Your browser remembers both preferences when local storage is available.

To run it on your computer, install **Node.js 22.13 or later** and npm. [Download the source ZIP](https://github.com/xhmrnz/tiliktunas/archive/refs/heads/main.zip), extract it, and open a terminal in the folder containing `package.json`.

```sh
npm ci
npm start
```

Open [TilikTunas on this computer](http://127.0.0.1:3000/). On Windows, you can also run [Jalankan-TilikTunas.cmd](Jalankan-TilikTunas.cmd) to install dependencies and start the local server.

| Try it | Steps |
|---|---|
| Measure without a camera | From the home page, open **Advanced tools → Measure in cm**. Adjust the sensitivity and inspect the selected area. |
| Explore growth and harvest | Open the [harvest demo](http://127.0.0.1:3000/#forecast/demo), change the target from 280 to 260 cm², and select **Try target**. |
| Estimate weight | Open the [regression demo](http://127.0.0.1:3000/#model/demo), enter an area of 180 cm², and compare the model’s performance with the mean-weight baseline. |
| Work offline | After installation, run `npm run build`. Open `TilikTunas.html` without a server. Your browser may keep data for this file separate from data for the local server. |

The demo links above require a running local server. In the offline version, open **Advanced tools** from the home page. The sample garden and model leave your own garden records untouched.

### Updating TilikTunas

New versions still read your existing history, garden records, and JSON backups.

**Local server.** Open the same address in your usual browser profile. TilikTunas can read **History** and **Garden** as long as the protocol, host, and port stay the same and the browser still has your site data.

**Offline HTML.** Browsers may store data separately for each HTML file. Before moving or deleting the old file, follow these steps.

1. Open the old HTML file in its original location using your usual browser profile.
2. Save two JSON backups using **History → Export** and **Garden → Export garden**.
3. Open `TilikTunas.html`. If your data is missing, import each backup from its corresponding menu.
4. Check your photos, plant profiles, and care records before deleting the old HTML file. Keep both backups somewhere safe.

### Identify a plant

On the [website](https://projects.xhmrnz.me/tiliktunas/), select **Identify plant**, point the camera at one leaf or flower, and take the photo. The app sends it to Pl@ntNet and shows up to three likely species. If the best score is below 5%, the app reports that it found no match instead of naming a plant. Your photo stays in place so you can crop it or try again. To identify a photo you already have, upload it and select **Identify plant**.

In Bahasa Indonesia, matches show a familiar name first, such as **Singkong** for *Manihot esculenta*. Names come from a list bundled with the app, so they also work offline and apply to older scans. If a species is missing from the list, the app asks GBIF, then falls back to the name from Pl@ntNet or the scientific name. Common names vary by region, so the scientific name always stays visible.

To use identification on your own server:

Measurements, journal entries, charts, and regression all work locally without an API key. To identify possible species from your own photos, copy [.env.example](.env.example) to `.env`, set `PLANTNET_API_KEY` using a key from [Pl@ntNet](https://my.plantnet.org/), and restart the server. Keep the key on the server.

For about 150 plants common in Indonesia, results and Garden profiles also show **How to care for it**: light, water, and a caution when the plant is poisonous. The advice is summarized from NC State Extension and NParks Singapore, with a link to the source page. It is general guidance, so adjust it to your soil and weather.

When you select **Identify plant** on your own server, it sends a JPEG prepared by the app to Pl@ntNet. It may also send scientific names or taxon IDs to GBIF to match the taxon and find a common name. Review the suggested species and photos before relying on a match. The labeled examples and green pixel counts in local mode do not identify species.

## Features

| Area | What you can do |
|---|---|
| Scanner | Use your camera, upload a JPG, PNG, or WebP file, capture your screen, crop the image, and review it. |
| Segmentation and measurement | Highlight green areas, export a PNG mask, and calibrate with a ruler or an [ArUco marker](output/pdf/Marker-TilikTunas.pdf). Measure width, length, area, and the distance between two points. |
| History and validation | Save favorites, search results, compare estimates with ruler measurements, review errors, and download CSV reports. |
| Garden | Create a profile for each plant, record planting dates and care, track watering and feeding schedules, manage photos, and back up your garden as JSON. |
| Growth | Plot measurements by photo date, compare two photos, play a time-lapse, and export a WebM video in supported browsers. |
| Weight and harvest | Record fresh weight, pair each measurement with a photo from the same day, check data quality, export CSV files, and stop reminders at the final harvest. |
| Weight estimation | Train a local model, review MAE, RMSE, and R², and export model parameters as JSON. Eligible overhead scans show the estimated or measured weight. |
| Harvest forecast | Save a target area or weight in a plant profile, change the forecast date, and see when the plant might reach its target. |

### From one pot to a forecast

1. Open **Garden → Add plant**. Create a separate profile for each pot, even if the plants share a name and species.
2. Select **Scan this plant**. Take an overhead photo with the size reference in the same plane as the part you want to measure. Check the mask, calibrate the scale, and save the photo. Link it to the profile with the correct observation date.
3. Repeat with a consistent camera position and calibration. Review the chart after several observations. Measurements from five qualifying dates unlock a short-term forecast.
4. To collect weight data, photograph the plant before cutting, then weigh it without the pot, growing medium, or excess water. In **Record weight**, choose the part you weighed and the overhead photo from that day. Avoid assigning a harvest weight to older photos.
5. Once you have enough plants, open **Advanced tools → Weight estimate**. Record predictions first, then compare them with scale readings for plants you excluded from training.

![Lettuce forecast showing measured points, the projected trend, and the target canopy area](docs/images/forecast-dark.png)

*The demo uses dates relative to today. The forecast date estimates when a plant will reach the target size. Check the plant itself for maturity and harvest readiness.*

## Technology

| Component | Technology and role |
|---|---|
| Website | Static files built by [build-web.js](build-web.js) and published with GitHub Pages. |
| Interface | HTML, responsive CSS, and JavaScript. Canvas, SVG, and keyboard controls support scanning, measurement, and charts. |
| Media | MediaDevices for camera and screen capture. Canvas and MediaRecorder for time-lapse videos. |
| Image processing | [OpenCV.js](https://github.com/TechStark/opencv-js) via `@techstark/opencv-js` 5.0.0-release.1 and a Web Worker for segmentation and marker detection. |
| Visualization | Three.js 0.170.0, WebGL 2, and a Canvas fallback. The 3D shape is an illustration estimated from a single photo. This view cannot measure physical depth. |
| Storage | Browser-specific `localStorage` for history and garden records. JSON for backups and models, CSV for tabular analysis. |
| Server | [Node.js](server.js) with its built-in HTTP module. [Pl@ntNet](https://my.plantnet.org/doc/api/identify) and [GBIF](https://techdocs.gbif.org/en/openapi/v1/species) support optional species identification. |
| Modeling | Statistics and regression run in JavaScript in the browser. No Python installation or dedicated GPU is required. |
| Testing | `node:test` and Playwright Core for Chrome and Edge. [package-lock.json](package-lock.json) lists the dependency versions. |

## How it works

### 1. Measuring plants from photos

[Segmentation](public/segment-core.js) converts colors to HSV and applies thresholds based on the sensitivity setting. It then uses morphological *opening* and filters out small connected components. The mask may include green backgrounds or miss yellowing leaves. Check it before saving.

- **Manual calibration** sets the scale to `s = reference length (cm) / reference length (pixels)`. Multiply the selected pixel count by `s²` to get the projected area.
- **ArUco calibration** uses the four corners of marker ID 0 from `DICT_4X4_50` and a homography to map the image plane to physical units. Measure the actual side length of the printed marker. See the [geometry code](public/measure-core.js) for the transformation.
- **Height** requires a calibrated side view. Confirm that the ruler spans the plant from base to tip. The area in an overhead photo is the projected canopy area. A single overhead view cannot separate overlapping leaves.

### 2. Estimating fresh weight

The [dataset builder](public/dataset-core.js) pairs one weighing per plant per date with a calibrated overhead photo. It excludes records with missing photos, sample data, mismatched pairs, and masks that touch the image edge from export. Side views are optional.

[Ordinary least squares regression](public/model-core.js) fits `weight_g = intercept + slope × area_cm²` for one species and one plant part. Each round of cross-validation holds out every observation of one plant. The remaining plants provide the training data for the regression and the mean-weight baseline.

| Metric | Interpretation |
|---|---|
| MAE | Mean absolute difference between predicted and measured weights, in grams. |
| RMSE | Root mean squared error, which places more weight on large errors. |
| R² | Compares squared prediction errors with the variation in measured weight. A perfect score is 1. Scores can be negative and are undefined when all measured weights are identical. |

TilikTunas requires at least five distinct plants, a positive slope, a lower MAE than the baseline, and an input area within the training range. [Estimates shown on scans](public/scan-estimate.js) exclude the entire history of the plant being assessed from training. A measured weight for the same plant part and date takes priority. The app keeps estimates separate from scale readings.

<details>
<summary>View cross-validation results for the simulated dataset</summary>

![Evaluation metrics and a comparison chart for the simulated weight model](docs/images/model-dark.png)

</details>

### 3. Forecasting growth

The [forecast](public/forecast-core.js) uses the mean canopy area for each of the five most recent observation dates. The slope accounts for the number of calendar days between observations. Starting with the latest measurement, the app calculates `projected area = latest area + daily growth rate × days ahead`.

TilikTunas checks for growth over both the last five dates and the last three. The forecast extends no further than the span of the five observations or 14 days after the last photo, whichever is shorter. To estimate error, the app predicts the fourth and fifth observations using only earlier data. It converts a weight target to an area only when a matching model passes validation.

**Limits.** The minimum of five plants, the five observation dates, and the 14-day forecast limit are experimental design choices. Internal tests and two historical comparisons cannot establish accuracy in a new growing environment. Validate estimates on separate plants and growing cycles before using them to guide cultivation decisions.

## Research and methods

These references explain the methods behind TilikTunas and describe other approaches. The local model learns from your garden records. TilikTunas includes no pretrained model weights from these publications.

| Source | Relevance to TilikTunas |
|---|---|
| Jung et al. (2015), [Image Processing Methods for Measurement of Lettuce Fresh Weight](https://doi.org/10.5307/JBE.2015.40.1.089) | Compares leaf image analysis with scale readings. The study used polynomial calibration. TilikTunas starts with linear regression on projected area. |
| Hemming et al. (2021), [Wageningen University & Research, Online Challenge Lettuce Images](https://doi.org/10.4121/15023088) | An example of a dataset combining RGB images, depth data, and reference measurements for lettuce trials. |
| Gong et al. (2026), [Predicting lettuce morphology from RGB images](https://www.nature.com/articles/s41598-026-74684-0) | A comparison with a convolutional neural network approach. The published results do not measure TilikTunas accuracy. |
| OpenCV, [HSV thresholding](https://docs.opencv.org/4.x/da/d97/tutorial_threshold_inRange.html), [ArUco detection](https://docs.opencv.org/4.x/d5/dae/tutorial_aruco_detection.html), and [homography](https://docs.opencv.org/4.x/d9/dab/tutorial_homography.html) | Color segmentation, detection of the four marker corners, and perspective correction on the reference plane. |
| [NIST/SEMATECH, Least Squares](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd431.htm) and [LeaveOneGroupOut](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.LeaveOneGroupOut.html) | Estimating coefficients and separating test data by plant. TilikTunas implements these methods in JavaScript. |
| Hyndman and Athanasopoulos, [Forecasting: Principles and Practice, Chapter 5](https://otexts.com/fpp3/toolbox.html) | Error metrics and sequential evaluation using only data available before each forecast date. |

## Privacy and backups

Your history and garden records stay in the browser you use. The website sends a photo to Pl@ntNet only when you identify a plant. Everything else stays on your device. Records belong to one web address, so export them before moving between the website and a local copy. Before switching devices or clearing browser storage, export **two JSON files**, one from **History** and one from **Garden**. The history backup contains photo previews. The garden backup contains profiles, locations, care records, photo links, weights, and targets. Keep the original photos separately if you need them for research.

The weight CSV omits photos and personal notes but includes IDs, species, and dates. Review it before sharing. Keep `.env`, personal photos, and exports out of Git. The server is intended for local use.

## Testing and documentation

```sh
npm test
npm run test:ui
```

Version 1.6.0 passed 128 Node.js tests and interface tests in Chrome on Windows. The tests cover the local server, the website build, and the offline HTML file. They use simulated camera input, identification services, and plant data. The live website was checked at version 1.2.0 against the real Pl@ntNet service using the three sample images. Identification with a physical phone camera has yet to be tested. Mobile layout tests emulate phone screen widths.

- The [technical guide](docs/panduan-teknis.md) (in Indonesian) covers the project structure, API contract, backup formats, formulas, and roadmap.
- The [manual test scenarios](test/antarmuka.md) (in Indonesian) cover physical devices and field validation.
- The repository includes the [DM Sans license](LICENSE-font.txt) and [Lucide icon license](LICENSE-lucide.txt). Indonesian plant names in [plant-names.js](public/plant-names.js) were contributed by the [iNaturalist](https://www.inaturalist.org/taxa) community. A distribution license for the application code has yet to be selected.

### Pl@ntNet attribution

The image-based plant species identification service used, is based on the Pl@ntNet recognition API, regularly updated and accessible through the site [my.plantnet.org](https://my.plantnet.org/).
