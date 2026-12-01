/* ==========================================
   DATA
========================================== */

const chords = [
    {
        name:"C MAJOR",
        notes:[60,64,67],
        labels:"C4 · E4 · G4",
        explanation:"C Major is made from C, E and G. C is the root, E is the third and G is the fifth. These three notes create a major chord.",
        formula:"Root + major third + perfect fifth"
    },
    {
        name:"G MAJOR",
        notes:[67,71,74],
        labels:"G4 · B4 · D5",
        explanation:"G Major uses G, B and D. Start with G, move up four semitones to B, then three semitones to D.",
        formula:"G + B + D"
    },
    {
        name:"A MINOR",
        notes:[69,72,76],
        labels:"A4 · C5 · E5",
        explanation:"A Minor uses A, C and E. It has a smaller third than a major chord, giving it a different sound.",
        formula:"Root + minor third + perfect fifth"
    },
    {
        name:"F MAJOR",
        notes:[65,69,72],
        labels:"F4 · A4 · C5",
        explanation:"F Major is made from F, A and C. Play all three together to create a full major chord.",
        formula:"F + A + C"
    },
    {
        name:"D MINOR",
        notes:[62,65,69],
        labels:"D4 · F4 · A4",
        explanation:"D Minor uses D, F and A. The minor third gives this chord its darker sound.",
        formula:"Root + minor third + perfect fifth"
    },
    {
        name:"E MINOR",
        notes:[64,67,71],
        labels:"E4 · G4 · B4",
        explanation:"E Minor uses E, G and B. Play all three notes together to hear a minor triad.",
        formula:"Root + minor third + perfect fifth"
    },
    {
        name:"C MAJOR 7",
        notes:[60,64,67,71],
        labels:"C4 · E4 · G4 · B4",
        explanation:"C Major 7 adds B to the C major triad. This extra note creates a richer, more open sound.",
        formula:"Root + major third + perfect fifth + major seventh"
    },
    {
        name:"D MINOR 7",
        notes:[60,62,65,69],
        labels:"C4 · D4 · F4 · A4",
        explanation:"D Minor 7 uses the notes D, F, A and C. C4 is voiced below D4 so the whole chord fits on this keyboard.",
        formula:"Root + minor third + perfect fifth + minor seventh"
    },
    {
        name:"G 7",
        notes:[62,65,67,71],
        labels:"D4 · F4 · G4 · B4",
        explanation:"G7 uses G, B, D and F. D4 and F4 are placed below G4 to keep every note within the playable octave.",
        formula:"Root + major third + perfect fifth + minor seventh"
    }
];

const bossChords = [0,2,1];

const names = [
    "C","C#","D","D#","E","F",
    "F#","G","G#","A","A#","B"
];

const keyMap = {
    a:60,w:61,s:62,e:63,d:64,f:65,
    t:66,g:67,y:68,h:69,u:70,j:71
};

/* ==========================================
   STATE
========================================== */

const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");

const W = 1000;
const H = 460;
const GROUND = 370;

let state = "menu";
let level = 0;
let score = 0;
let mistakes = 0;
let camera = 0;
let worldTime = 0;
let lastFrameTime = 0;
let jumpBuffer = 0;
let soundEnabled = true;

let audio = null;
let midiAccess = null;

const heldNotes = new Set();
const heldKeys = new Set();
// A note can be held by more than one input at once (mouse + computer + MIDI).
const noteSources = new Map();

let bossHP = 3;
let bossRound = 0;
let currentChallenge = null;
let targetNotes = new Set();
let challengeType = "normal";
let wrongAttempts = 0;
let wrongAttemptLocked = false;
let tutorialActive = false;
let lessonTimer = null;

const player = {
    x:120,
    y:GROUND,
    vy:0,
    jumping:false,
    frame:0
};

const gatePositions = [850,1700,2550,3400,4250,5100];

let obstacles = [];

function makeObstacles() {
    obstacles = [
        {x:440,w:42,h:48,passed:false},
        {x:1240,w:48,h:60,passed:false},
        {x:2100,w:42,h:52,passed:false},
        {x:2950,w:50,h:65,passed:false},
        {x:3800,w:48,h:58,passed:false},
        {x:4650,w:52,h:68,passed:false}
    ];
}

/* ==========================================
   SAVED PROGRESS
========================================== */

const SAVE_KEY = "keybound-progress-v1";
let savedProgress = { bestScore:0, bestLevel:0, completedRuns:0 };

function loadProgress() {
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
        if (saved && typeof saved === "object") {
            savedProgress = {
                bestScore: Math.max(0, Number(saved.bestScore) || 0),
                bestLevel: Math.max(0, Math.min(6, Number(saved.bestLevel) || 0)),
                completedRuns: Math.max(0, Number(saved.completedRuns) || 0)
            };
        }
    } catch (error) {
        // Private browsing or blocked storage should never stop the game.
    }
    const best = document.getElementById("bestScore");
    if (best) best.textContent = String(savedProgress.bestScore).padStart(4,"0");
    const record = document.getElementById("savedRecord");
    if (record) record.textContent = "PERSONAL BEST: " + savedProgress.bestScore +
        " · FURTHEST GATE: " + savedProgress.bestLevel + "/06 · COMPLETIONS: " + savedProgress.completedRuns;
}

function saveProgress(completed=false) {
    savedProgress.bestScore = Math.max(savedProgress.bestScore, score);
    savedProgress.bestLevel = Math.max(savedProgress.bestLevel, Math.min(6, level));
    if (completed) savedProgress.completedRuns++;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(savedProgress)); } catch (error) {}
    const best = document.getElementById("bestScore");
    if (best) best.textContent = String(savedProgress.bestScore).padStart(4,"0");
    const record = document.getElementById("savedRecord");
    if (record) record.textContent = "PERSONAL BEST: " + savedProgress.bestScore +
        " · FURTHEST GATE: " + savedProgress.bestLevel + "/06 · COMPLETIONS: " + savedProgress.completedRuns;
}

/* ==========================================
   DOM HELPERS
========================================== */

function show(id) {
    document.getElementById(id).classList.add("show");
}

function hide(id) {
    document.getElementById(id).classList.remove("show");
}

function setFeedback(message) {
    document.getElementById("feedback").textContent = message;
}

function updateStats() {
    document.getElementById("score").textContent =
        String(score).padStart(4,"0");

    document.getElementById("level").textContent =
        String(Math.min(level+1,gatePositions.length)).padStart(2,"0")+
        " / " + String(gatePositions.length).padStart(2,"0");

    document.getElementById("progress").style.width =
        (level/gatePositions.length*100)+"%";
}

function currentChord() {
    return chords[currentChallenge];
}

/* ==========================================
   AUDIO
========================================== */


let pianoSampler = null;
let pianoReady = false;
let pianoLoading = false;
let pianoLoadPromise = null;
let fallbackContext = null;
const fallbackVoices = new Map();

function startFallbackNote(note, velocity=0.8) {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!fallbackContext) fallbackContext = new AudioContextClass();
        if (fallbackContext.state === "suspended") fallbackContext.resume();
        if (fallbackVoices.has(note)) return;
        const oscillator = fallbackContext.createOscillator();
        const gain = fallbackContext.createGain();
        oscillator.type = "triangle";
        oscillator.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
        gain.gain.setValueAtTime(0.0001, fallbackContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.03, velocity * 0.16), fallbackContext.currentTime + 0.025);
        oscillator.connect(gain);
        gain.connect(fallbackContext.destination);
        oscillator.start();
        fallbackVoices.set(note, {oscillator, gain});
    } catch (error) {}
}

function stopFallbackNote(note) {
    const voice = fallbackVoices.get(note);
    if (!voice || !fallbackContext) return;
    const now = fallbackContext.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0.0001, now, 0.08);
    try { voice.oscillator.stop(now + 0.35); } catch (error) {}
    fallbackVoices.delete(note);
}

async function initAudio() {
    if (!soundEnabled || pianoReady) return;
    if (pianoLoading) return pianoLoadPromise;
    if (!window.Tone) {
        const status = document.getElementById("grandPianoStatus");
        if (status) status.textContent = "SAMPLED PIANO UNAVAILABLE — SYNTH BACKUP ACTIVE";
        return;
    }

    pianoLoading = true;
    const status = document.getElementById("grandPianoStatus");
    if (status) status.textContent = "GRAND PIANO: LOADING SAMPLED INSTRUMENT…";

    pianoLoadPromise = (async () => {
        try {
            if (Tone.context.state !== "running") await Tone.start();
            pianoSampler = new Tone.Sampler({
                urls: {
                    A0:"A0.mp3", C1:"C1.mp3", "D#1":"Ds1.mp3", "F#1":"Fs1.mp3",
                    A1:"A1.mp3", C2:"C2.mp3", "D#2":"Ds2.mp3", "F#2":"Fs2.mp3",
                    A2:"A2.mp3", C3:"C3.mp3", "D#3":"Ds3.mp3", "F#3":"Fs3.mp3",
                    A3:"A3.mp3", C4:"C4.mp3", "D#4":"Ds4.mp3", "F#4":"Fs4.mp3",
                    A4:"A4.mp3", C5:"C5.mp3", "D#5":"Ds5.mp3", "F#5":"Fs5.mp3",
                    A5:"A5.mp3", C6:"C6.mp3", "D#6":"Ds6.mp3", "F#6":"Fs6.mp3",
                    A6:"A6.mp3", C7:"C7.mp3", "D#7":"Ds7.mp3", "F#7":"Fs7.mp3",
                    C8:"C8.mp3"
                },
                release: 1.6,
                baseUrl: "https://tonejs.github.io/audio/salamander/"
            }).toDestination();
            pianoSampler.volume.value = -6;

            await Promise.race([
                Tone.loaded(),
                new Promise((_, reject) => window.setTimeout(() => reject(new Error("Piano sample loading timed out")), 15000))
            ]);
            pianoReady = true;
            if (status) status.textContent = "GRAND PIANO: SAMPLED SALAMANDER PIANO READY";
            heldNotes.forEach(note => {
                stopFallbackNote(note);
                try { pianoSampler.triggerAttack(midiName(note), Tone.now(), 0.8); } catch (e) {}
            });
        } catch (error) {
            if (status) status.textContent = "SAMPLED PIANO OFFLINE — SYNTH BACKUP ACTIVE";
            if (pianoSampler && !pianoReady) {
                try { pianoSampler.dispose(); } catch (e) {}
                pianoSampler = null;
            }
        } finally {
            pianoLoading = false;
            pianoLoadPromise = null;
        }
    })();
    return pianoLoadPromise;
}

function midiName(note) {
    return names[note % 12] + (Math.floor(note / 12) - 1);
}

function playNote(note, velocity=0.8) {
    if (!soundEnabled) return;
    initAudio();
    if (pianoSampler && pianoReady) {
        try {
            stopFallbackNote(note);
            pianoSampler.triggerAttack(midiName(note), Tone.now(), Math.max(.05, velocity));
            return;
        } catch(e) {}
    }
    startFallbackNote(note, velocity);
}

function stopSound(note) {
    stopFallbackNote(note);
    if (pianoSampler && pianoReady) {
        try { pianoSampler.triggerRelease(midiName(note), Tone.now()); } catch(e) {}
    }
}

function toggleSound() {
    soundEnabled = !soundEnabled;

    document.getElementById("soundBtn").textContent =
        soundEnabled ? "SOUND ON" : "SOUND OFF";

    if (!soundEnabled) {
        if (pianoSampler && pianoReady) pianoSampler.releaseAll();
        [...fallbackVoices.keys()].forEach(stopFallbackNote);
    } else {
        if (pianoReady && pianoSampler) {
            heldNotes.forEach(note => {
                try { pianoSampler.triggerAttack(midiName(note), Tone.now(), 0.8); } catch (e) {}
            });
        } else {
            initAudio();
        }
    }
}

async function retryPiano() {
    if (pianoLoading) return;
    if (pianoSampler && !pianoReady) {
        try { pianoSampler.dispose(); } catch (error) {}
    }
    pianoSampler = null;
    pianoReady = false;
    await initAudio();
}

async function playChordSound(notes) {
    if (!soundEnabled || !Array.isArray(notes) || !notes.length) return;
    await initAudio();
    if (pianoSampler && pianoReady) {
        // Tone.Sampler attacks all notes at the same timestamp for a real chord.
        try { pianoSampler.triggerAttackRelease(notes.map(midiName), 1.1, Tone.now(), 0.85); } catch (error) {}
    } else {
        notes.forEach(note => startFallbackNote(note, 0.8));
        window.setTimeout(() => notes.forEach(stopFallbackNote), 1100);
    }
}

async function playExample() {
    if (currentChallenge === null || currentChallenge === undefined) return;
    const chord = currentChord();
    if (chord) await playChordSound(chord.notes);
}

async function playPracticeChord() {
    const chord = chords[practiceIndex];
    if (chord) await playChordSound(chord.notes);
}

/* ==========================================
   MIDI
========================================== */

async function connectMIDI() {
    initAudio();

    if (!navigator.requestMIDIAccess) {
        document.getElementById("midiStatus").textContent =
            "MIDI NOT SUPPORTED";
        return;
    }

    try {
        midiAccess = await navigator.requestMIDIAccess();

        function setupInputs() {
            const activeInputIds = new Set([...midiAccess.inputs].map(input => input.id));
            [...noteSources.entries()].forEach(([note, sources]) => {
                [...sources].filter(source => source.startsWith("midi:") && !activeInputIds.has(source.slice(5)))
                    .forEach(source => noteOff(note, source));
            });
            midiAccess.inputs.forEach(input => {
                input.onmidimessage = event => {
                    const [status,note,velocity] = event.data;
                    const command = status & 0xf0;

                    if (command===0x90 && velocity>0) {
                        noteOn(note,velocity/127,"midi:"+input.id);
                    }

                    if (command===0x80 ||
                       (command===0x90 && velocity===0)) {
                        noteOff(note,"midi:"+input.id);
                    }
                };
            });

            const connected = midiAccess.inputs.size > 0;
            if (!connected) {
                [...noteSources.entries()].forEach(([note, sources]) => {
                    [...sources].filter(source => source.startsWith("midi:")).forEach(source => noteOff(note, source));
                });
            }
            const label = document.getElementById("midiStatus");

            label.textContent = connected
                ? "MIDI CONNECTED"
                : "MIDI DISCONNECTED";

            label.classList.toggle("connected",connected);
        }

        setupInputs();
        midiAccess.onstatechange = setupInputs;

    } catch(error) {
        document.getElementById("midiStatus").textContent =
            "MIDI CONNECTION FAILED";
    }
}

/* ==========================================
   NOTE INPUT
========================================== */

function noteOn(note, velocity=.8, source="legacy") {
    let sources = noteSources.get(note);
    if (!sources) {
        sources = new Set();
        noteSources.set(note, sources);
    }
    if (sources.has(source)) return;
    const wasAlreadyHeld = sources.size > 0;
    sources.add(source);
    heldNotes.add(note);
    if (!wasAlreadyHeld) playNote(note, velocity);
    updatePiano();
    checkChord();
    checkPracticeChord();
    if (activeSong) checkSongNote(note);
}

function noteOff(note, source=null) {
    const sources = noteSources.get(note);
    if (sources) {
        if (source === null) sources.clear();
        else sources.delete(source);
        if (sources.size > 0) return;
        noteSources.delete(note);
    }
    heldNotes.delete(note);
    stopSound(note);
    if (heldNotes.size === 0) wrongAttemptLocked = false;
    if (pitchClasses().size < 3) window.clearTimeout(lessonTimer);
    updatePiano();
    checkPracticeChord();
    checkChord();
}

function releaseAllNotes() {
    [...heldNotes].forEach(note => noteOff(note));
    noteSources.clear();
    heldKeys.clear();
}

function pitchClasses() {
    return new Set([...heldNotes].map(n=>n%12));
}

window.addEventListener("keydown",event => {
    if (event.code==="Space" || event.code==="ArrowUp") {
        event.preventDefault();
        if (!event.repeat) jump();
        return;
    }

    const key = event.key.toLowerCase();

    if (key in keyMap && !heldKeys.has(key)) {
        heldKeys.add(key);
        noteOn(keyMap[key],.8,"computer:"+key);
    }
});

window.addEventListener("keyup",event => {
    const key = event.key.toLowerCase();

    if (key in keyMap) {
        heldKeys.delete(key);
        noteOff(keyMap[key],"computer:"+key);
    }
});

window.addEventListener("blur",releaseAllNotes);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        releaseAllNotes();
        lastFrameTime=0;
    }
});

/* ==========================================
   PIANO DISPLAY
========================================== */

const keyboard = document.getElementById("keyboard");

const whiteNotes = [0,2,4,5,7,9,11];

const blackNotes = {
    1:1,3:2,6:4,8:5,10:6
};

function createPiano() {
    whiteNotes.forEach(pc => {
        const key = document.createElement("button");

        key.className = "white-key";
        key.dataset.pc = pc;
        key.textContent = names[pc] + (pc===0 ? "4" : "");

        const midiNote = 60+pc;

        keyboard.appendChild(key);
        addPointerNote(key,midiNote);
    });

    Object.entries(blackNotes).forEach(([pc,pos]) => {
        const key = document.createElement("button");

        key.className = "black-key";
        key.dataset.pc = pc;
        key.textContent = names[pc];
        key.style.left = (pos/7*100)+"%";

        const midiNote = 60+Number(pc);

        keyboard.appendChild(key);
        addPointerNote(key,midiNote);
    });
}

function addPointerNote(key,note) {
    key.setAttribute("aria-label", midiName(note) + " piano key");
    key.setAttribute("type", "button");
    key.addEventListener("pointerdown", event => {
        event.preventDefault();
        try { key.setPointerCapture(event.pointerId); } catch (error) {}
        noteOn(note,.8,"pointer:"+event.pointerId);
    });
    const release = event => {
        if (event) event.preventDefault();
        noteOff(note,event ? "pointer:"+event.pointerId : null);
    };
    key.addEventListener("pointerup", release);
    key.addEventListener("pointercancel", release);
    key.addEventListener("lostpointercapture", release);
    key.addEventListener("contextmenu", event => event.preventDefault());
}

function updatePiano() {
    const active = pitchClasses();

    document.querySelectorAll(".white-key,.black-key")
        .forEach(key => {
            // Only illuminate keys that are currently being played.
            // Chord/song target notes are shown in the lesson and sheet panels,
            // not permanently painted onto the on-screen game keyboard.
            key.classList.toggle(
                "active",
                active.has(Number(key.dataset.pc))
            );
            key.classList.remove("target-key");
        });

    const list = document.getElementById("noteList");
    list.innerHTML = "";

    const notes = [...active];

    if (!notes.length) {
        list.innerHTML =
            '<span class="note-pill">NO NOTES PLAYED</span>';
        return;
    }

    notes.forEach(pc => {
        const pill = document.createElement("span");
        pill.className = "note-pill active";
        pill.textContent = names[pc];
        list.appendChild(pill);
    });
}

/* ==========================================
   SHEET MUSIC
========================================== */

function createSheet(notes) {
    const positions = notes.length === 1 ? [250]
        : notes.length === 2 ? [205,335]
        : notes.length === 3 ? [160,275,390]
        : [110,210,310,410];

    let svg = `
    <svg viewBox="0 0 440 185"
         xmlns="http://www.w3.org/2000/svg">

        <rect width="440" height="185" fill="#f0efe9"/>

        <g stroke="#222" stroke-width="1.2">
            <path d="
                M20 55 H420
                M20 75 H420
                M20 95 H420
                M20 115 H420
                M20 135 H420
            "/>
        </g>

        <text x="28" y="115" font-size="90"
              fill="#222" font-family="serif">𝄞</text>
    `;

    notes.forEach((note,index) => {
        const pc = note%12;
        const octave = Math.floor(note/12)-1;
        const letter = names[pc][0];

        const order = ["C","D","E","F","G","A","B"];
        const position = octave*7+order.indexOf(letter);
        const e4 = 4*7+2;
        const step = position-e4;
        const y = 135-step*10;
        const x = positions[index];

        // Ledger lines belong on ledger-line pitches (C4, A3, etc.), not on every note below the staff.
        if (step < 0 && step % 2 === 0) {
            svg += `
                <line x1="${x-15}" y1="${y}"
                x2="${x+15}" y2="${y}"
                stroke="#222" stroke-width="1.5"/>
            `;
        }

        if (names[pc].includes("#")) {
            svg += `<text x="${x-23}" y="${y+6}"
                    font-size="22" fill="#111">♯</text>`;
        }

        svg += `
            <ellipse cx="${x}" cy="${y}"
            rx="10" ry="7" fill="#111"
            transform="rotate(-20 ${x} ${y})"/>

            <line x1="${x+9}" y1="${y}"
            x2="${x+9}" y2="${y-43}"
            stroke="#111" stroke-width="2.5"/>
        `;
    });

    svg += "</svg>";

    return svg;
}

/* ==========================================
   LEARNING SYSTEM
========================================== */

function showLesson() {
    const chord = currentChord();

    document.getElementById("lessonTag").textContent =
        "MUSICAL LESSON";

    document.getElementById("lessonTitle").textContent =
        wrongAttempts ? "NOT QUITE. LET'S LEARN!" : "LET'S LEARN!";

    document.getElementById("lessonDescription").textContent =
        wrongAttempts
        ? "That combination wasn't the chord we needed. No worries — here's how to play it."
        : "Here's how to understand the chord before trying it.";

    const notes = document.getElementById("lessonNotes");
    notes.innerHTML = "";

    chord.notes.forEach(note => {
        const item = document.createElement("div");
        item.className = "lesson-note";
        item.textContent = names[note%12];
        notes.appendChild(item);
    });

    document.getElementById("lessonExplanation").textContent =
        chord.explanation+" Formula: "+chord.formula+".";

    document.getElementById("lessonSheet").innerHTML =
        createSheet(chord.notes);

    hide("challenge");
    hide("bossChallenge");
    show("lesson");

    state = "lesson";
    releaseAllNotes();
}

function backToChallenge() {
    hide("lesson");

    state = challengeType==="boss"
        ? "boss"
        : (tutorialActive ? "tutorial" : "challenge");

    show(challengeType==="boss"
        ? "bossChallenge"
        : "challenge");

    document.getElementById("detected").textContent =
        "TRY PLAYING THE CHORD AGAIN.";

    document.getElementById("bossDetected").textContent =
        "TRY PLAYING THE CHORD AGAIN.";

    releaseAllNotes();
}

/* ==========================================
   CHORD CHALLENGES
========================================== */

function openChallenge(type,index) {
    challengeType = type;
    currentChallenge = index;
    wrongAttempts = 0;
    wrongAttemptLocked = false;

    const chord = chords[index];

    const boss = type==="boss";

    document.getElementById("chordName").textContent =
        chord.name;

    document.getElementById("chordDescription").textContent =
        chord.explanation;

    document.getElementById("sheet").innerHTML =
        createSheet(chord.notes);

    document.getElementById("sheetLabel").textContent =
        chord.labels;

    document.getElementById("challengeTag").textContent =
        boss ? "BOSS ATTACK" : "MUSICAL GATE";

    document.getElementById("detected").textContent =
        "WAITING FOR YOUR NOTES...";

    document.getElementById("detected").style.color =
        "#c9ffb4";

    hide("lesson");
    targetNotes = new Set(chord.notes.map(note => note % 12));
    updatePiano();

    state = boss ? "boss" : "challenge";
    if (boss) {
        document.getElementById("bossChordName").textContent = chord.name;
        document.getElementById("bossSheet").innerHTML = createSheet(chord.notes);
        document.getElementById("bossSheetLabel").textContent = chord.labels;
        document.getElementById("bossDetected").textContent = "WAITING FOR YOUR NOTES...";
        show("bossChallenge");
    } else {
        hide("bossChallenge");
        show("challenge");
    }
}

function checkChord() {
    if (state!=="challenge" && state!=="boss" && state!=="tutorial") return;
    if (currentChallenge === null || !chords[currentChallenge]) return;

    const active = pitchClasses();

    const required = new Set(
        currentChord().notes.map(note=>note%12)
    );

    if ([...required].every(note=>active.has(note)) && [...active].every(note=>required.has(note))) {
        correctChord();
        return;
    }

    const detected = document.getElementById(
        challengeType==="boss" ? "bossDetected" : "detected"
    );

    if (active.size === 0) {
        detected.style.color = "#c9ffb4";
        detected.textContent = "WAITING FOR YOUR NOTES...";
        return;
    }

    detected.style.color = "#c9ffb4";
    detected.textContent =
        "HEARING: "+[...active].map(n=>names[n]).join(" · ");

    // Three different pitches without a correct chord
    // trigger a learning moment.
    if (active.size>=3) {
        if (!wrongAttemptLocked) {
            wrongAttempts++;
            mistakes++;
            wrongAttemptLocked = true;
        }

        detected.style.color = "#ffaaaa";
        detected.textContent = "NOT QUITE — LET'S LEARN THIS CHORD.";

        window.clearTimeout(lessonTimer);
        const challengeAtMistake = currentChallenge;
        const typeAtMistake = challengeType;
        lessonTimer = window.setTimeout(() => {
            if ((state==="challenge" || state==="boss" || state==="tutorial") &&
                currentChallenge === challengeAtMistake && challengeType === typeAtMistake) {
                showLesson();
            }
        },500);
    }
}

function correctChord() {
    if (state!=="challenge" && state!=="boss" && state!=="tutorial") return;
    window.clearTimeout(lessonTimer);

    if (state==="tutorial") {
        hide("challenge");
        targetNotes.clear();
        updatePiano();
        score += 50;
        updateStats();
        setFeedback("Great! You played C major. Your adventure is ready.");
        tutorialActive = false;
        startGame();
        score = 50;
        updateStats();
        return;
    }

    const wasBoss = challengeType==="boss";

    state = "opening";

    score += 100;
    saveProgress();

    document.getElementById("score").textContent =
        String(score).padStart(4,"0");

    document.getElementById("detected").textContent =
        "✓ PERFECT! CHORD ACCEPTED.";

    document.getElementById("bossDetected").textContent =
        "✓ PERFECT! BOSS DAMAGED.";

    releaseAllNotes();

    setTimeout(() => {
        if (state!=="opening") return;

        if (wasBoss) {
            bossHP--;
            bossRound++;

            updateBossHealth();

            if (bossHP<=0) {
                finishGame();
            } else {
                const next = bossChords[bossRound];
                openChallenge("boss",next);

                document.getElementById("bossDescription").textContent =
                    "The boss is weakening! Play the next chord.";
            }
        } else {
            level++;
            saveProgress();

            hide("challenge");

            if (level>=gatePositions.length) {
                startBossIntro();
            } else {
                state="running";
                updateStats();
                updateAdventure();
            }
        }
    },900);
}

/* ==========================================
   TUTORIAL
========================================== */

function startTutorial() {
    tutorialActive = true;
    wrongAttempts = 0;
    wrongAttemptLocked = false;
    state = "tutorial";
    targetNotes = new Set(chords[0].notes.map(note => note % 12));
    updatePiano();

    hide("menu");

    currentChallenge = 0;
    challengeType = "normal";

    document.getElementById("challengeTag").textContent =
        "YOUR FIRST LESSON";

    document.getElementById("chordName").textContent =
        "C MAJOR";

    document.getElementById("chordDescription").textContent =
        "Let's start with your first chord. C Major uses C, E and G.";

    document.getElementById("sheet").innerHTML =
        createSheet(chords[0].notes);

    document.getElementById("sheetLabel").textContent =
        "C4 · E4 · G4";

    document.getElementById("detected").textContent =
        "PLAY C + E + G TO CONTINUE.";

    show("challenge");
}

function startGame() {
    tutorialActive = false;
    hide("menu");
    hide("challenge");
    hide("bossChallenge");
    hide("lesson");
    hide("bossIntro");
    hide("victory");

    resetWorld();
    state="running";

    document.getElementById("adventureTitle").textContent =
        "The First Gate";

    setFeedback("Your adventure has started. Press SPACE to jump.");
    updateAdventure();
}

/* ==========================================
   BOSS
========================================== */

function startBossIntro() {
    state="bossIntro";
    hide("challenge");
    updateStats();
    show("bossIntro");

    document.getElementById("adventureTitle").textContent =
        "The Dissonant";

    document.getElementById("adventureText").textContent =
        "The final enemy is waiting. Defeat it with three chords.";
}

function startBoss() {
    hide("bossIntro");

    bossHP=3;
    bossRound=0;

    updateBossHealth();

    document.getElementById("worldLabel").textContent =
        "FINAL WORLD — THE DISSONANT";

    openChallenge("boss",bossChords[0]);

    document.getElementById("bossDescription").textContent =
        "The boss has three health points. Play the correct chord to attack.";
}

function updateBossHealth() {
    const health = document.getElementById("bossHealth");
    health.innerHTML = "";

    for (let i=0;i<3;i++) {
        const heart = document.createElement("div");
        heart.className = "heart"+(i>=bossHP?" lost":"");
        health.appendChild(heart);
    }
}

/* ==========================================
   GAME WORLD
========================================== */

function jump() {
    if (state==="menu" || state==="tutorial") return;
    initAudio();

    if (state==="hit") {
        state="running";
        jumpBuffer=0;
        player.vy=-14;
        player.jumping=true;
        setFeedback("Nice recovery — keep moving!");
        return;
    }

    if (state==="running") {
        // A short jump buffer makes jumps register just before landing.
        jumpBuffer=9;
        if (!player.jumping) {
            player.vy=-14;
            player.jumping=true;
            jumpBuffer=0;
        }
    }
}

function drawBackground() {
    ctx.fillStyle="#101010";
    ctx.fillRect(0,0,W,H);

    // Moon
    ctx.beginPath();
    ctx.arc(810,85,32,0,Math.PI*2);
    ctx.fillStyle="#eee";
    ctx.fill();

    // Mountains
    ctx.fillStyle="#1b1b1b";

    for (let i=0;i<9;i++) {
        const x=i*190-(camera*.18)%190;

        ctx.beginPath();
        ctx.moveTo(x,310);
        ctx.lineTo(x+95,160+(i%3)*25);
        ctx.lineTo(x+190,310);
        ctx.fill();
    }

    // Stars
    ctx.fillStyle="#777";

    for (let i=0;i<65;i++) {
        const x=((i*173-camera*.08)%W+W)%W;
        const y=25+(i*47)%220;
        ctx.fillRect(x,y,2,2);
    }
}

function drawGround() {
    ctx.fillStyle="#eee";
    ctx.fillRect(0,GROUND,W,3);

    ctx.fillStyle="#171717";
    ctx.fillRect(0,GROUND+3,W,H-GROUND);

    ctx.strokeStyle="#333";

    for (let i=0;i<30;i++) {
        const x=((i*65-camera)%W+W)%W;
        ctx.beginPath();
        ctx.moveTo(x,GROUND+20);
        ctx.lineTo(x-25,GROUND+35);
        ctx.stroke();
    }
}

function drawPlayer() {
    const x=player.x-camera;
    const y=player.y;
    const leg=state==="running"
        ? Math.sin(player.frame*.25)*10
        : 0;

    ctx.fillStyle="rgba(255,255,255,.15)";
    ctx.beginPath();
    ctx.ellipse(x+15,GROUND+3,21,4,0,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle="#f5f5f0";

    ctx.beginPath();
    ctx.arc(x+14,y-45,12,0,Math.PI*2);
    ctx.fill();

    ctx.fillRect(x+8,y-33,12,24);

    ctx.strokeStyle="#f5f5f0";
    ctx.lineWidth=5;
    ctx.lineCap="round";

    ctx.beginPath();
    ctx.moveTo(x+10,y-28);
    ctx.lineTo(x,y-16+leg);

    ctx.moveTo(x+18,y-28);
    ctx.lineTo(x+29,y-16-leg);

    ctx.moveTo(x+10,y-9);
    ctx.lineTo(x+4+leg,y);

    ctx.moveTo(x+18,y-9);
    ctx.lineTo(x+27-leg,y);
    ctx.stroke();
}

function drawObstacles() {
    obstacles.forEach(o=>{
        if (o.passed) return;

        const x=o.x-camera;
        if (x<-100 || x>W+100) return;

        ctx.fillStyle="#eee";
        ctx.fillRect(x,GROUND-o.h,o.w,o.h);

        ctx.fillStyle="#111";
        ctx.fillRect(x+7,GROUND-o.h+8,o.w-14,4);
    });
}

function drawGates() {
    gatePositions.forEach((position,index)=>{
        if (index<level) return;

        const x=position-camera;
        if (x<-100 || x>W+100) return;

        const pulse=Math.sin(worldTime*.05)*5;

        ctx.strokeStyle=index===level?"#fff":"#777";
        ctx.lineWidth=3;
        ctx.strokeRect(x,200+pulse,70,170);

        ctx.fillStyle="#fff";
        ctx.textAlign="center";
        ctx.font="30px serif";
        ctx.fillText("♪",x+35,285+pulse);

        ctx.font="10px monospace";
        ctx.fillText("GATE "+(index+1),x+35,185+pulse);
        ctx.textAlign="left";
    });
}

function drawBoss() {
    if (state==="bossIntro" || state==="boss") {
        const x=760;
        const y=265+Math.sin(worldTime*.04)*8;

        ctx.save();
        ctx.translate(x,y);

        ctx.fillStyle="#ddd";
        ctx.beginPath();
        ctx.moveTo(-55,45);
        ctx.lineTo(-45,-20);
        ctx.lineTo(-20,-55);
        ctx.lineTo(0,-25);
        ctx.lineTo(25,-60);
        ctx.lineTo(50,-15);
        ctx.lineTo(55,45);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle="#111";
        ctx.fillRect(-28,-15,12,8);
        ctx.fillRect(16,-15,12,8);

        ctx.strokeStyle="#111";
        ctx.lineWidth=4;
        ctx.beginPath();
        ctx.moveTo(-12,18);
        ctx.lineTo(12,18);
        ctx.stroke();

        ctx.restore();
    }
}

/* ==========================================
   MAIN UPDATE LOOP
========================================== */

function updateGame(timestamp=0) {
    // Normalize physics to 60 FPS so the game speed is consistent on fast monitors.
    const delta = lastFrameTime ? Math.min((timestamp-lastFrameTime)/16.667, 2) : 1;
    lastFrameTime = timestamp;
    worldTime += delta;

    if (state==="running" || state==="hit") {
        player.frame += delta;

        if (state==="running") {
            player.x += 3*delta;
        }

        player.vy += .65*delta;
        player.y += player.vy*delta;

        if (player.y>=GROUND) {
            player.y=GROUND;
            player.vy=0;
            player.jumping=false;
            if (state==="running" && jumpBuffer>0) {
                player.vy=-14;
                player.jumping=true;
                jumpBuffer=0;
            }
        }
        if (jumpBuffer>0) jumpBuffer=Math.max(0,jumpBuffer-delta);

        camera=Math.max(0,player.x-260);

        if (state==="running") {
            for (const o of obstacles) {
                if (o.passed) continue;

                const collision =
                    player.x+25>o.x &&
                    player.x<o.x+o.w &&
                    player.y>GROUND-o.h+5;

                if (collision) {
                    // Give the player enough room to run up and jump over the obstacle.
                    player.x=Math.max(camera + 40, o.x - 60);
                    player.y=GROUND;
                    player.vy=0;
                    player.jumping=false;
                    state="hit";

                    setFeedback(
                        "You hit an obstacle. Press SPACE to jump again."
                    );
                    break;
                }

                if (player.x>o.x+o.w) {
                    o.passed=true;
                }
            }

            if (state==="running" && level<gatePositions.length) {
                if (player.x+30>=gatePositions[level]) {
                    player.x=gatePositions[level]-30;
                    openChallenge("normal",level);
                }
            }
        }
    }

    drawBackground();
    drawGround();
    drawObstacles();
    drawGates();
    drawPlayer();
    drawBoss();

    if (state==="hit") {
        ctx.fillStyle="#fff";
        ctx.textAlign="center";
        ctx.font="bold 15px Outfit";
        ctx.fillText("PRESS SPACE TO JUMP",500,75);
        ctx.textAlign="left";
    }

    requestAnimationFrame(updateGame);
}

/* ==========================================
   ADVENTURE UI
========================================== */

function updateAdventure() {
    const titles = [
        "The First Gate",
        "The Echo",
        "The Silent Path",
        "The Final Song",
        "The Minor Passage",
        "The Last Resonance"
    ];

    const descriptions = [
        "Your journey begins. Learn the C Major chord.",
        "The world gets harder. Watch your timing.",
        "New musical challenges await.",
        "Your final song is approaching.",
        "A new minor chord stands between you and the final world.",
        "One last chord gate remains before The Dissonant."
    ];

    document.getElementById("gateStatus").textContent =
        "GATE "+String(level+1).padStart(2,"0");

    document.getElementById("adventureTitle").textContent =
        titles[level] || "The Dissonant";

    document.getElementById("adventureText").textContent =
        descriptions[level] || "Prepare for the boss.";

    updateStats();
}

/* ==========================================
   VICTORY AND RESTART
========================================== */

function finishGame() {
    state="victory";
    saveProgress(true);

    hide("bossChallenge");
    hide("challenge");
    show("victory");

    document.getElementById("progress").style.width="100%";

    document.getElementById("results").textContent =
        "FINAL SCORE: "+score+
        " | CHORDS MASTERED: "+(gatePositions.length+bossChords.length)+
        " | LEARNING MOMENTS: "+mistakes;
}

function resetWorld() {
    level=0;
    score=0;
    mistakes=0;
    wrongAttempts=0;
    wrongAttemptLocked=false;
    bossHP=3;
    bossRound=0;
    camera=0;
    worldTime=0;
    lastFrameTime=0;
    jumpBuffer=0;

    player.x=120;
    player.y=GROUND;
    player.vy=0;
    player.jumping=false;
    player.frame=0;

    makeObstacles();
    releaseAllNotes();
    targetNotes.clear();

    hide("menu");
    hide("challenge");
    hide("lesson");
    hide("bossIntro");
    hide("bossChallenge");
    hide("victory");

    updatePiano();
    updateStats();
}

function restart() {
    resetWorld();
    startGame();
}


/* ==========================================
   EXTRA LEARNING MODES
========================================== */
function switchFeature(name, button) {
    if (name !== "songs" && activeSong) stopSong();
    document.querySelectorAll(".feature-tab").forEach(tab => tab.classList.toggle("active", tab === button));
    document.querySelectorAll(".feature-section").forEach(section => section.classList.remove("active"));
    if (name === "adventure") {
        document.getElementById("adventureSection").classList.add("active");
        document.querySelector(".game").scrollIntoView({behavior:"smooth",block:"center"});
        return;
    }
    document.getElementById(name + "Section").classList.add("active");
    document.getElementById(name + "Section").scrollIntoView({behavior:"smooth",block:"start"});
    if (name === "theory") {
        renderTheoryKeyboard();
        document.getElementById("theorySheet").innerHTML = createSheet([60,64,67]);
    }
    if (name === "practice") selectPracticeChord(0, document.querySelector("#practiceChordButtons button"));
    if (name === "freeplay") initAudio();
}

function renderTheoryKeyboard() {
    const el = document.getElementById("theoryKeyboard");
    if (el.dataset.ready) return;
    el.dataset.ready = "1";
    const whites = [0,2,4,5,7,9,11,12,14,16,17,19,21,23];
    whites.forEach((n, i) => {
        const key = document.createElement("button");
        key.className = "white-key";
        key.textContent = names[n % 12] + (n===0 ? "3" : n===12 ? "4" : "");
        key.dataset.note = n + 48;
        addPointerNote(key,n+48);
        el.appendChild(key);
    });
    const blackPositions = [
        [1,0],[3,1],[6,3],[8,4],[10,5],
        [13,7],[15,8],[18,10],[20,11],[22,12]
    ];
    blackPositions.forEach(([pc,pos]) => {
        const key = document.createElement("button");
        key.className = "black-key";
        key.textContent = names[pc];
        key.style.left = ((pos+1)/14*100) + "%";
        key.dataset.note = pc + 48;
        addPointerNote(key,pc+48);
        el.appendChild(key);
    });
    // Keep the theory keyboard neutral until the learner selects a note.
}
function highlightTheoryNote(letter) {
    renderTheoryKeyboard();
    const el = document.getElementById("theoryKeyboard");
    el.querySelectorAll("button").forEach(key => {
        const midi = Number(key.dataset.note);
        key.classList.toggle("target-key", names[midi%12][0] === letter && (letter !== "C" || midi === 60));
    });
}
function showTheoryLesson(topic) {
    const lessons = {
        keys:["White and black keys","White keys use the seven letters C, D, E, F, G, A and B. Black keys are the notes between some white keys. A black key can have two names, such as C-sharp or D-flat."],
        octaves:["Octaves","An octave is the distance from one note to the next note with the same letter. For example, C4 to C5 is one octave. The note pattern repeats across the piano."],
        staff:["Reading the staff","The treble-clef lines from bottom to top are E, G, B, D and F. The spaces are F, A, C and E. Notes higher on the staff sound higher."],
        major:["Major chords","A major triad has a root, a major third and a perfect fifth. C major is C–E–G. Play those three notes together."],
        minor:["Minor chords","A minor triad has a root, a minor third and a perfect fifth. A minor is A–C–E. The middle note is one semitone lower than in a major chord."],
        sevenths:["Seventh chords","A seventh chord adds a fourth note above a triad. C major 7 uses C, E, G and B. Seventh chords create a richer harmony than basic three-note chords."]
    };
    const [title, body] = lessons[topic];
    document.getElementById("theoryLesson").innerHTML = "<strong>"+title+"</strong><p>"+body+"</p>";
}
let practiceIndex = 0;
function checkPracticeChord() {
    const section = document.getElementById("practiceSection");
    if (!section || !section.classList.contains("active")) return;

    const practiceChord = chords[practiceIndex];
    if (!practiceChord) return;
    const required = new Set(practiceChord.notes.map(note => note % 12));
    const active = pitchClasses();
    const feedback = document.getElementById("practiceFeedback");

    if ([...required].every(note => active.has(note)) &&
        [...active].every(note => required.has(note))) {
        feedback.textContent = "✓ CORRECT — " + practiceChord.name + "!";
        feedback.style.color = "#c9ffb4";
    } else if (active.size >= 3) {
        feedback.textContent = "NOT QUITE — " + practiceChord.labels + ". TRY AGAIN.";
        feedback.style.color = "#ffaaaa";
    } else if (active.size > 0) {
        feedback.textContent = "HEARING: " + [...active].map(note => names[note]).join(" · ");
        feedback.style.color = "#ddd";
    } else {
        feedback.textContent = "PLAY " + chords[practiceIndex].labels + " TO PRACTISE.";
        feedback.style.color = "#c9ffb4";
    }
}

function selectPracticeChord(index, button) {
    if (!chords[index]) return;
    practiceIndex = index;
    const chord = chords[index];
    document.querySelectorAll("#practiceChordButtons button").forEach(b=>b.classList.remove("active"));
    if (button) button.classList.add("active");
    document.getElementById("practiceSheet").innerHTML = createSheet(chord.notes);
    document.getElementById("practiceLabel").textContent = chord.labels;
    document.getElementById("practiceExplanation").innerHTML = "<strong>"+chord.name+"</strong><p>"+chord.explanation+"</p><p class=\"piano-tip\">FORMULA: "+chord.formula+"</p>";
    targetNotes = new Set(chord.notes.map(n=>n%12));
    updatePiano();
    document.getElementById("practiceFeedback").textContent = "PLAY " + chord.labels + " TO PRACTISE.";
    document.getElementById("practiceFeedback").style.color = "#c9ffb4";
}
const songs = {
    twinkle:{name:"Twinkle, Twinkle",notes:[60,60,67,67,69,69,67,65,65,64,64,62,62,60]},
    ode:{name:"Ode to Joy",notes:[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62]}
};
let activeSong = null, songPosition = 0;
function startSong(which) {
    if (!songs[which]) return;
    activeSong = songs[which]; songPosition = 0;
    showSongNote();
}
function showSongNote() {
    if (!activeSong) return;
    const note = activeSong.notes[songPosition];
    targetNotes = new Set([note%12]);
    updatePiano();
    document.getElementById("songSheet").innerHTML = createSheet([note]);
    document.getElementById("songPracticeInfo").innerHTML = "<strong>"+activeSong.name+"</strong><p>Note "+(songPosition+1)+" of "+activeSong.notes.length+": <strong>"+midiName(note)+"</strong>. Read the note on the staff, then play it. Piano keys only light while pressed.</p>";
}
function checkSongNote(note) {
    if (!activeSong) return;
    const expected = activeSong.notes[songPosition];
    if (note !== expected) {
        document.getElementById("songPracticeInfo").innerHTML =
            "<strong>Not that note yet</strong><p>Try "+midiName(expected)+". Check the note shown on the staff.</p>";
        return;
    }
    document.getElementById("songPracticeInfo").innerHTML =
        "<strong>Correct note!</strong><p>"+midiName(expected)+" — keep going.</p>";
    songPosition++;
    if (songPosition >= activeSong.notes.length) {
        document.getElementById("songPracticeInfo").innerHTML =
            "<strong>Song complete!</strong><p>Great work. Choose another song to practise again.</p>";
        document.getElementById("songSheet").innerHTML = "";
        activeSong = null;
        targetNotes.clear();
        updatePiano();
        return;
    }
    window.setTimeout(() => {
        if (activeSong) showSongNote();
    }, 350);
}
function songNext() {
    if (!activeSong) {
        document.getElementById("songPracticeInfo").innerHTML = "<strong>Choose a song first</strong><p>Select Twinkle, Twinkle or Ode to Joy.</p>";
        return;
    }
    songPosition++;
    if (songPosition >= activeSong.notes.length) {
        document.getElementById("songPracticeInfo").innerHTML = "<strong>Song complete!</strong><p>Nice work. Choose another song to practise again.</p>";
        targetNotes.clear(); updatePiano(); activeSong = null;
        document.getElementById("songSheet").innerHTML = "";
        return;
    }
    showSongNote();
}
function stopSong() {
    activeSong = null; targetNotes.clear(); updatePiano();
    document.getElementById("songSheet").innerHTML = "";
    document.getElementById("songPracticeInfo").innerHTML = "<strong>Practice stopped</strong><p>Choose a song when you're ready.</p>";
}


/* ==========================================
   INITIALIZE
========================================== */

createPiano();
makeObstacles();
loadProgress();
updateStats();
renderTheoryKeyboard();
document.getElementById("theorySheet").innerHTML = createSheet([60,64,67]);
selectPracticeChord(0, document.querySelector("#practiceChordButtons button"));
updateGame();
