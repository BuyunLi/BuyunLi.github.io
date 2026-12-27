# buyunli.github.io

Personal website of Buyun Li, built with Jekyll and published by GitHub Pages.

## Updating the site

Almost everything is plain text in `_data/`. Edit a file on GitHub, commit, and the site rebuilds in a minute or two.

| To change | Edit |
| --- | --- |
| A paper, its status, links, abstract, or talks | `_data/papers.yml` |
| Research questions and theme names on the research page | `_data/themes.yml` (`question` and `name`) |
| Student comments | `_data/testimonials.yml` |
| Courses and evaluation ratings | `_data/teaching.yml` |
| Appointment, education, awards, service | `_data/cv.yml` |
| Title, department, email, profile links | `_config.yml` |
| The CV PDF | replace `files/Buyun_Li_CV.pdf`, keeping the name |
| The photo | replace `images/portrait-stage.webp` (black and white, on black, 1354 by 1960 pixels) and `images/id.jpg`. Also remake `images/social-card.png` (1200 by 630), which shows the photo, name, and title when a link is shared |

When a paper is accepted, move it to the top of `_data/papers.yml` and set `group: published`, `status: "Published"`, `detail` (volume, issue, pages), and the journal link.

Old links to `files/Buyun CV V7.pdf` and `files/cv.pdf` redirect to the CV page (see `redirect_from` in `cv.html`).

Pages: `index.html`, `publications.html`, `teaching.html`, `cv.html`. Design: `assets/css/site.css`. Demos and keynote mode: `assets/js/site.js`.

The homepage is written as slides: each `<section data-slide>` in `index.html` is one. Its headlines and short texts are in that file, so edit them there when a finding changes. "Play as a keynote" shows the same slides full screen; use the arrow keys to move and Esc to leave.

The three demos (pain, nurses, hotel) are drawn by code and are illustrations, not results. `images/still-*.webp` are pictures of them for browsers without JavaScript.

Files from the previous version of the site are still in the repository but are not published. They are listed under `exclude` in `_config.yml`.

Fonts: Source Sans 3 and EB Garamond, under the SIL Open Font License (see `assets/fonts/stage/`).
