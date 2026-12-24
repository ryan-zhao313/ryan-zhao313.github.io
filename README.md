# Put It Back

Three small, slow browser games: go fishing, walk a herd home, and fling some stars back.

Plain HTML, CSS and JavaScript with no build step. To run it locally:

```
python -m http.server
```

Before publishing a change, run `node stamp.mjs`. It tags the scripts and styles with a version, so browsers never mix old files with new ones.

Fonts are Bagel Fat One and Rethink Sans, both under the SIL Open Font License (see `fonts/LICENSE.txt`).
