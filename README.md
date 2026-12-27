# CueShift

[Open CueShift](https://ajel88.github.io/CueShift/)

Fix a constant subtitle delay or steady drift in a UTF-8 SRT file.

Add a local video, pause at a spoken line and press Set here beside its caption. Repeat for a later line, then scrub or click a preview row to check the correction. Playback depends on browser codec support. The preview shows one active caption at a time. Export retains overlaps.

Search all captions matches text throughout the subtitle file and shows the first 100 matches. Clicking a result jumps to its corrected time. Clearing the search restores the preview. The export always includes the entire file.

## Example

The sample's first line starts at 5 seconds but the speaker begins at 6. Ten minutes later the last line is 3 seconds early. The middle caption needs a 2-second correction. Try changing the last video time and watch the middle line move.

Choose two captions and type their actual start times from the video. For a fixed delay, select the same caption twice. Save a new SRT and check it in your player.

## How timing works

CueShift maps both original anchor times to the new video times with one linear transformation. It adjusts every start and end, even outside the anchors, rounding to milliseconds. It refuses negative timestamps, reversed anchors and zero-length results.

Use standard SRT timing lines and UTF-8 input up to 5 MiB. The preview shows the first 100 cues plus anchors and the last caption. The download includes every cue. Cuts, inserted ads and separate edits may require different adjustments for different sections.

## Local use

Keep `index.html`, `app.js` and `core.js` together and open the HTML file in a modern browser. Run `node test.js` with Node 24 to check the core logic. No package install is required.

## Privacy and deployment

Video and subtitle files stay on your device. Export creates a new subtitle file. The public app does not need a service API key. Never embed private tokens in the HTML or JavaScript. Use fictional examples for public issues. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) logs visitor IP addresses.
