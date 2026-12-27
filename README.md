# buyunli.github.io

Personal website of Buyun Li, built with Jekyll and published by GitHub Pages.

## Updating the site

Almost everything is plain text in `_data/`. Edit a file on GitHub, commit, and the site rebuilds in a minute or two.

| To change | Edit |
| --- | --- |
| A paper, its status, links, abstract, or talks | `_data/papers.yml` |
| Research themes on the homepage | `_data/themes.yml` |
| Student comments | `_data/testimonials.yml` |
| Courses and evaluation ratings | `_data/teaching.yml` |
| Appointment, education, awards, service | `_data/cv.yml` |
| Title, department, email, profile links | `_config.yml` |
| The CV PDF | replace `files/Buyun_Li_CV.pdf`, keeping the name |
| The photo | replace `images/portrait.webp` (transparent background, 677 by 1000 pixels) and `images/id.jpg` |

When a paper is accepted, move it to the top of `_data/papers.yml` and set `group: published`, `status: "Published"`, `detail` (volume, issue, pages), and the journal link. The homepage then features it as the latest publication.

Old links to `files/Buyun CV V7.pdf` and `files/cv.pdf` redirect to the CV page (see `redirect_from` in `cv.html`).

Pages: `index.html`, `publications.html`, `teaching.html`, `cv.html`. Design: `assets/css/site.css`. Motion and controls: `assets/js/site.js`. The line drawings are in `_includes/art/`.

The homepage shows up to three papers for pain and service operations and two for nurse staffing, in the order they appear in `_data/papers.yml`. The Research page always shows all of them.

Files from the previous version of the site are still in the repository but are not published. They are listed under `exclude` in `_config.yml`.

Font: Overpass, under the SIL Open Font License (see `assets/fonts/overpass/`).
