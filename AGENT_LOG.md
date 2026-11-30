# Agent Log

A record of every coding agent session used to build this portfolio, as the course syllabus requires for any use of generative AI.

- **Tool:** Claude Code (desktop app, run locally, so sessions have no shareable link)
- **Model:** Opus 5.5 (`claude-opus-5-5`)
- **Repository:** https://github.com/aki1005/aki-portfolio
- **Live site:** https://aki1005.github.io/aki-portfolio/

Each entry lists what I asked for, what the agent did, and what I reviewed or changed myself.

---

## Session 1: 2026-11-30, project setup

**What I asked for**
- Read the assignment instructions (PDF) and summarize the requirements.
- Set up the repository's basic files (README and similar) before building the site.
- Keep a record of the build process so it can be submitted.

**What the agent did**
- Read the assignment and listed the requirements: an About section, at least eight work items (three or more business or analytics related), a photo gallery of at least ten of my own photos stored in the repo, desktop and mobile support, a design improved over several rounds, and a commit history built in small steps.
- Chose plain HTML, CSS, and JavaScript hosted on GitHub Pages (deploy from `main`, root folder), so there is no build step.
- Created `README.md`, `.gitignore` (keeps private files such as Word resumes out of the public repo), and this `AGENT_LOG.md`.

**What I reviewed or changed**
- Checked the README and the planned site structure.
- Turned on GitHub Pages myself (Deploy from a branch, `main`, `/ (root)`) and added the site URL to the repository's About section. The agent confirmed that the repo is public, the Pages build succeeded, and the site loads.

**Next steps**
- Send the materials for each section (About, work items, photos) and build the site one section at a time, with a commit after each step.

---

## Session 2: 2026-11-30, homepage and About section

**What I asked for**
- Build the About section from my details: name (Aki Wang), education (BA in Accounting, Shenzhen University; MS in Business Analytics, UIUC), interests (travel, anime), target roles (marketing, product operations, product management), and my contact email.

**What the agent did**
- Created `index.html` with a sticky header, a hero introduction, an About section (intro text plus Education, Looking for, and Interests cards), and a Contact section with my email.
- Created `assets/css/style.css`: warm off-white background, navy text, coral accent, Fraunces headings with Inter body text, and responsive breakpoints at 820px and 640px.
- Created `assets/js/main.js`: a hamburger menu for phones that closes after a link is tapped or Escape is pressed.
- Tested in a browser at 1280px (desktop) and 375px (phone): text is readable, there is no sideways scrolling, and the mobile menu opens, closes, and jumps to the right section.
- Used only the facts I provided and added no made-up details (no graduation years or extra claims).

**What I reviewed or changed**
- Design round 1: I didn't like the coral color scheme and asked for a cream base with dark navy accents. The agent replaced the color tokens (cream background, deep navy text, buttons, timeline dots, and tags, and warm beige tags for interests) and re-checked desktop and phone views.
- Design round 2: the cream still looked too yellow, so I asked for a less yellow shade. The agent shifted the background, cards, borders, and interest tags to a neutral ivory (`#f9f8f4`) and kept the navy accents.
- Design round 3: I chose a cooler light gray-white instead. The agent set the background to `#f7f7f5`, cards to pure white, and borders and interest tags to neutral grays, keeping the navy accents.

**Commits**
- Add homepage structure with About and Contact sections
- Add stylesheet with responsive layout for homepage
- Add mobile navigation menu toggle

---

## Session 3: 2026-11-30, first work item (BADM 557 Tableau project)

**What I asked for**
- Turn my BADM 557 Business Intelligence final project (a Tableau workbook analyzing the UCI Online Retail II dataset) into a page on my site.
- I chose to show the charts as images exported from Tableau, so they match the original work exactly.

**What the agent did**
- Read the workbook structure (a 5-point Tableau story, Q1–Q5, with 10 sheets and their chart titles), my report draft, and my data cleaning log. These files stay on my computer and were not added to the repo.
- Created `projects/retail-customer-value.html` with an overview, the business problem and five research questions, a data and preparation section (key numbers and a table of cleaning steps), and credits for the UCI dataset. All numbers come from my report and cleaning log.
- Added project page styles (meta box, stat tiles, scrollable tables, figure captions) and a Work section on the homepage with a card linking to the project.
- Tested at desktop and phone widths: no sideways scrolling, and the tables and stat tiles reflow on small screens.

**Still to do**
- Add the exported Tableau images and the Q1–Q5 findings once I send them.

**Commits**
- Add retail customer value project page with problem and data sections
- Add styles for project pages and work cards
- Add Work section to homepage with first project card

---

<!--
Template for new sessions:

## Session N: YYYY-MM-DD, short title

**What I asked for**
-

**What the agent did**
-

**What I reviewed or changed**
-

**Commits**
-
-->
