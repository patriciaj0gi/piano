KEYBOUND — UPDATED PROJECT

FILES
- index.html  Main page and game interface
- style.css   Original monochrome design and responsive layout
- script.js   Game logic, piano input, sound, lessons and progress saving

RUN IT
1. Extract the KEYBOUND project folder.
2. Open that folder in Visual Studio Code.
3. Open index.html with Live Server.

CONTROLS
- SPACE or UP ARROW: jump
- A W S E D F T G Y H U J: play C4 through B4
- Mouse / touch: press and hold the on-screen piano keys
- MIDI keyboard: use CONNECT MIDI

AUDIO
The game uses Tone.js and sampled Salamander grand-piano recordings from the Tone.js sample host.
An internet connection is needed to download the library and piano samples. If the samples cannot
load, the game switches to its built-in synthesized backup sound. Use RETRY PIANO AUDIO in Free Play
to try loading the samples again.

SAVED PROGRESS
Best score, furthest gate and completed runs are saved in this browser using localStorage.
Clearing browser site data will clear this saved record.
