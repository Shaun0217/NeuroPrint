# Audit

Everything the site had before the cinematic rebuild, taken from `main` at 5f66c77. All of it must still work.

To recheck, run `node tools/audit.mjs`. It needs nothing installed. It compares the site with `tools/audit-baseline.json` and fails if a page, download, form field or outside link is missing, if a printed file has changed, if any link inside the site is broken, or if a region page or the teacher page loads 3D code.

## Printed QR addresses

These are glued to models in schools. Never rename, move, redirect or delete them.

| Printed address | Also works without .html | Page |
|---|---|---|
| /frontal-lobe.html | /frontal-lobe | Frontal Lobe |
| /prefrontal-cortex.html | /prefrontal-cortex | Prefrontal Cortex |
| /motor_cortex.html | /motor_cortex | Motor Cortex |
| /somatosensory_cortex.html | /somatosensory_cortex | Somatosensory Cortex |
| /parietal.html | /parietal | Parietal Lobe |
| /temporal.html | /temporal | Temporal Lobe, and the splenium pad on the cut face |
| /occipital.html | /occipital | Occipital Lobe |
| /corpus_callosum.html | /corpus_callosum | Corpus Callosum |
| /cerebellum.html | /cerebellum | Cerebellum |
| /brainstem.html | /brainstem | Brainstem |

I read the codes from the label sheet and from a photo of a real model. Nine decoded to `https://neuroprint.info/<name>.html`. The occipital code was too small to read in the image, so its address is taken from the label file's pattern.

The splenium pad opens temporal.html. That page has to keep its "Scanned this from the flat, cut face?" note, and brain_3d.html has to keep the Cutaway slider it points to.

## Pages

GitHub Pages serves each one with and without `.html`.

| Address | Title |
|---|---|
| /404.html | Page not found |
| /about.html | About |
| /blog.html | Blog |
| /body_map.html | Body Map |
| /brain-explorer/ | Explore the brain in 3D |
| /brain_3d.html | 3D Brain Model |
| /brain_games.html | Brain Games |
| /brain_quiz.html | Brain Anatomy Quiz |
| /case_files.html | Case Files |
| /contact.html | Contact |
| /explore_brain_nav.html | Brain Regions |
| /find_it.html | Find It |
| /flashcards.html | Brain Flashcards |
| /fundraisers.html | Fundraisers |
| /games_nav.html | Labs and Games |
| / | NeuroPrint \| Interactive Brain Models for Education |
| /neuron_lab.html | Neuron Lab |
| /passport.html | Brain Passport |
| /perception_lab.html | Perception Lab |
| /privacy.html | Privacy Policy |
| /quiz_maker.html | Quiz and Bingo Maker |
| /request_model.html | Request a Model |
| /resources.html | Teacher Resources |
| /signal_tours.html | Signal Tours |
| /split_brain.html | Split-Brain Lab |
| /terms.html | Terms of Service |
| /thank-you.html | Thank You |

New: /press.html. brain-explorer/ was not in the repo before this branch.

## Downloads

All five are on resources.html.

| File | Size |
|---|---|
| NeuroPrint_Anatomy_Worksheet_Pack.pdf | 707 KB |
| NeuroPrint_Teacher_Guide.pdf | 414 KB |
| NeuroPrint_Student_Quiz.pdf | 47 KB |
| NeuroPrint_Brain_Region_Card.pdf | 352 KB |
| NeuroPrint_QR_Region_Labels.pdf | 374 KB |

## Forms

Both send to Formspree. The addresses, field names, field types and required fields are unchanged.

| Page | Sends to | Fields (* is required) |
|---|---|---|
| contact.html | https://formspree.io/f/xpwwbagv | name*, _replyto*, phone, message*, _redirect |
| request_model.html | https://formspree.io/f/xovvodko | name*, email*, phone*, use-type*, school-name, age, source, address*, city*, state*, zip*, donate-checkbox, donation |

## Outside links

| Link | On |
|---|---|
| https://theneurodiary.blog | every page |
| https://doi.org/10.1002/ana.24179 | body_map.html |
| https://doi.org/10.1038/s41586-023-05964-2 | body_map.html |
| https://sketchfab.com/dgallichan | brain_3d.html |
| http://creativecommons.org/licenses/by/4.0/ | brain_3d.html |
| https://sketchfab.com/3d-models/brain-cadd2bde67404c43b2359a6a3281d84a | brain_3d.html |
| https://formspree.io/f/xpwwbagv | contact.html |
| https://doi.org/10.1111/j.1467-9280.2006.01693.x | find_it.html |
| https://doi.org/10.1037/0033-2909.132.3.354 | flashcards.html |
| https://doi.org/10.1113/jphysiol.1952.sp004764 | neuron_lab.html |
| https://doi.org/10.1037/0033-2909.109.2.163 | perception_lab.html |
| https://doi.org/10.1111/j.1467-9280.1997.tb00427.x | perception_lab.html |
| https://formspree.io/f/xovvodko | request_model.html |
| https://doi.org/10.1007/s00221-001-0906-7 | signal_tours.html |
| https://doi.org/10.1038/nrn1723 | split_brain.html |
| https://doi.org/10.1093/brain/aww358 | split_brain.html |
| https://doi.org/10.1371/journal.pone.0071275 | split_brain.html |

Google Fonts is no longer used. The font is now in `fonts/`.

## Files nothing links to

They were public before, so they stay at the same addresses: Simple_Cartoon_Brain_Logo.png, Simple_Cartoon_Brain_Logo_Transparent.png, brain_games_logo.png, brain_icon.png, brain_model.glb, brain_quiz_logo.png.png, brain_regions.txt, education_picture.png, png_qr.png, profile.jpeg, question-mark-brain-like-quiz-600nw-397593346.webp, robots.txt, sitemap.xml.

There is also a PDF whose name starts with `digital_sat_`. It looks personal. See the notes for the owner.

## Backend

There is no Supabase, no database and no build step. The site is plain files on GitHub Pages.
