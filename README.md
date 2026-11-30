# Aki's Portfolio

A personal portfolio website showcasing my work in data and business analytics, along with other projects I have created.

**Live site:** https://aki1005.github.io/aki-portfolio/

## About this project

This site was built for the graduate (ACCY 593, 4-credit) Portfolio Website project. The goal is a professional portfolio that I can share with employers and keep growing after the course. The site was built by directing a coding agent (Claude Code) through many small rounds of design and content improvements.

## What's on the site

| Section | Description |
| --- | --- |
| **About** | Who I am, what I study, what I'm interested in, and how to reach me |
| **Work** | At least eight work items, including data analytics and business projects. Each has a title, a short description, and the work itself shown on the page |
| **Photo gallery** | Photos I have taken, stored in this repository |

## Tech stack

- Plain **HTML, CSS, and JavaScript**, with no build step
- Hosted on **GitHub Pages** (Source: Deploy from a branch, `main`, `/ (root)`)
- Responsive layout that works on desktop and mobile

## Project structure

```
aki-portfolio/
├── index.html          # Home / About
├── projects/           # One page per work item
├── assets/
│   ├── css/            # Stylesheets
│   ├── js/             # Scripts
│   └── images/         # Photos and project images
├── AGENT_LOG.md        # Record of coding agent sessions
└── README.md
```

## Run locally

No installation is needed. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Use of generative AI

This site was built with **Claude Code** (desktop app, run locally) using the **Opus 5.5** model. Every agent session is recorded in [AGENT_LOG.md](AGENT_LOG.md), as the course syllabus requires for any use of generative AI. All content, including project descriptions, numbers, and photos, is my own work or is credited to its source.

## Credits

Data sources, group members, and any third-party code are credited on the page of the project that uses them.

## License

© 2026 Aki. All rights reserved. Photos and written content may not be reused without permission.
