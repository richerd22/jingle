# The Jingle - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    JINGLE_REPORT=src/content JINGLE_OUT=. STRICT=1 python3 src/build.py
    JINGLE_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-packages.json`, `*-makers.json`, `*-stations.json`, `*-rules.json`) become /packages/, /makers/, /stations/ and /rules/, each also published as JSON.
The hub's cart machine lives in `app.js` (formant synthesis: every letter is a list of vowels and consonants, sung by five voices) and `style.css` (`.jg`). The melody was written for the page and belongs to no station.
