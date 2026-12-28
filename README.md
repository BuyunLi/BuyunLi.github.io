# buyunli.github.io

Personal website of Buyun Li, built with Jekyll and published by GitHub Pages.

## Updating the site

Almost everything is plain text in `_data/`. Edit a file on GitHub, commit, and the site rebuilds in a minute or two.

| To change | Edit |
| --- | --- |
| A paper, its status, links, abstract, or talks | `_data/papers.yml` |
| Research questions and theme names on the papers page | `_data/themes.yml` (`question` and `name`) |
| Student comments | `_data/testimonials.yml` |
| Courses and evaluation ratings | `_data/teaching.yml` |
| Appointment, education, awards, service | `_data/cv.yml` |
| Title, department, email, profile links | `_config.yml` |
| The CV PDF | replace `files/Buyun_Li_CV.pdf`, keeping the name |
| The photo | replace `images/portrait.webp` (in color, background removed, 677 by 1000 pixels). Also remake `images/social-card.png` (1200 by 630), which shows the photo, name, and title when a link is shared |

When a paper is accepted, move it to the top of `_data/papers.yml` and set `group: published`, `status: "Published"`, `detail` (volume, issue, pages), and the journal link.

Old links to `files/Buyun CV V7.pdf` and `files/cv.pdf` redirect to the CV page (see `redirect_from` in `cv.html`).

Pages: `index.html`, `publications.html`, `teaching.html`, `cv.html`. The column with the photo and menu, and the footer, are in `_layouts/default.html`. Design: `assets/css/site.css`.

The introduction, the achievements list, and the finding under each model are in `index.html`. Edit them there when a paper moves forward or a finding changes.

The four models are in `assets/js/models.js`, and `assets/js/site.js` draws them. They are illustrations, not results. The pain model is set so that an early visit saves about a quarter of visits, close to the paper; the other numbers are made up. "Show the code" on the homepage displays the functions in `models.js` exactly as written there. `images/still-*.webp` are pictures of the models for browsers without JavaScript.

Files from the previous version of the site are still in the repository but are not published. They are listed under `exclude` in `_config.yml`.

Font: Recursive, under the SIL Open Font License (see `assets/fonts/recursive/`).
