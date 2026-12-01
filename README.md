# SAGA

**A Surgical Agentic Generation Architecture for Perception-in-the-Loop Controllable Video Generation**

Qirui Zhong, Juncheng Wang, Shujun Wang, and Cheng Xue.

[Project website](https://zh-qr.github.io/saga/) · [Paper](https://arxiv.org/abs/2611.37029)

SAGA coordinates state estimation, verification, refinement, and feedback across video segments to improve control of frozen surgical video generators. This repository hosts the project website, instrument-motion visualizations, method figures, project video, and SurgControl-Bench results.

## Preview locally

The website uses static HTML, CSS, and JavaScript and requires no build step.

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000> in a browser.

## Website files

- `index.html`: project description, method, visualizations, results, and benchmark.
- `site-config.js`: project metadata, authors, paper link, and video settings.
- `results-data.js`: data used by the interactive results.
- `styles.css` and `app.js`: responsive layout, visualizations, and media controls.
- `assets/`: reference frames, method figures, project video, poster, and favicon.
- `.nojekyll`: serves the static website directly on GitHub Pages.

## Publishing

GitHub Pages serves the root directory of the `main` branch. Updates pushed to `main` are published automatically.

## Contact

[Qirui Zhong](mailto:qiruizhong@seu.edu.cn)
