# Color Grader

A small color grading tool for travel and mountain footage, built around the Fujifilm X-T2 and DaVinci Resolve.

- Browser app with live before/after preview
- Exports 3D LUTs (`.cube`) for video and graded JPEGs for photos
- Selective photo edits with a brush, magic select or gradient (dehaze, highlights, clarity and more)
- Camera profiles: Fujifilm F-Log, Sony S-Log3, Apple Log, DJI D-Log, Panasonic V-Log, Rec.709
- Italy and mountain looks, plus a Fusion effect for grain, halation, sharpening and vignette

**Try it:** https://zivcohen.org/color-grader/

## Install into DaVinci Resolve (Windows)

Requires Node.js and DaVinci Resolve.

```
node build.js
```

This writes the LUTs into Resolve's LUT folder, installs the effect, and creates `films.js` from the
film print LUTs that ship with Resolve. That file is Blackmagic Design's data, so it is not in this repo.
Without it the app still runs, with film print blending turned off.

Then open `index.html`. See `GUIDE.txt` for camera settings and the node tree.
