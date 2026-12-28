# Strings — Project instructions for the coding agent

Read this entire file before implementing the app. The following instructions apply throughout all 43 sections of the build prompt below. The project name is **Strings**.

## Work autonomously on my computer

You have my permission to use the full computer access your environment provides to build, test, commit, push, and deploy this project. Use the terminal, editor, browser, Git, GitHub, Vercel, and existing authenticated sessions as needed. Install project dependencies and use available command-line tools. Carry out routine steps yourself. Keep changes scoped to Strings and preserve unrelated work. Ask before incurring charges, changing repository visibility, or making destructive changes.

## Commit and push regularly

- Work in this existing Git repository, which I connected to GitHub through VS Code. Inspect the working tree, remotes, branch, and upstream before editing. Preserve the existing history and remote. Do not create a second repository.
- Make small, coherent commits at meaningful checkpoints throughout development, such as a working lesson flow, a tested tuner, or a deployment fix. Review the diff, stage only relevant files, run appropriate checks, and use descriptive commit messages. Include this brief in the first project commit if it is still untracked.
- Push completed checkpoints to GitHub regularly. Use a feature branch and previews for unfinished work. Integrate tested releases into the production branch, expected to be main, following existing branch protections. Never force-push or overwrite my changes. If a required review blocks a merge, provide the pull request link and the specific action needed.
- Keep credentials, environment files containing secrets, local Vercel metadata, personal recordings, and practice data out of Git and public build outputs.

## Publish a live website on Vercel

I authorize you to publish the app publicly on Vercel and set up automatic deployments from this GitHub repository. Deliver a stable HTTPS production URL on **vercel.app** that I can open on my phone or laptop with my computer turned off.

1. Check the existing GitHub and Vercel connections. Reuse the correct Strings project if one is linked. Otherwise create a project under my account and connect this repository using Vercel's Git integration. Prefer the project name strings. Accept an available Vercel-generated subdomain if needed. Leave unrelated projects and domains unchanged.
2. Configure the framework, project root, install and build commands, output settings, and routing for the chosen stack. Verify deep links work after refresh. Keep private data local as described in the brief.
3. Configure automatic production deployments from the production branch and preview deployments for development branches or pull requests. Verify the connection with a real project push. If only a direct CLI deployment is possible initially, deploy the tested build that way and clearly identify any remaining Git integration step.
4. Publish the first usable, tested version as soon as it is ready. Continue building the rest of the brief and ship tested updates to the same production URL. Check build logs and resolve failures. A local development server, static file on disk, or temporary preview alone does not fulfill this request.
5. Open the production URL in a signed-out browser and verify it loads without a Vercel login. Test onboarding, a lesson, audio after user interaction, progress after reload, mobile layout, and direct navigation. Check microphone permission handling and distinguish browser checks from tests requiring a real guitar. Confirm the deployed revision matches the intended release.
6. Give me the clickable production URL, GitHub repository link, deployed commit, automatic deployment status, checks performed, and any remaining limitations. Document the deployment workflow in the README.

## If access is missing

Use existing sign-ins first. If you need my involvement, tell me exactly which service is blocked, what permission is missing, where to click or which command to run, and how to tell when it worked. Prefer an official browser sign-in or device authorization flow. If a token or API key is genuinely required, specify the minimum permissions, variable name, and secure place for me to enter it locally or in Vercel. Never ask me to paste secrets into chat, expose them in browser code, print them, or commit them. Continue independent work while waiting, then resume and verify the blocked step.

---

# MASTER PROMPT — Build My Personal Electric Guitar Learning Platform

## 1. Your role and objective

You are an expert full-stack software engineer, product designer, UX researcher, professional electric guitarist, music educator, and digital signal processing engineer.

I want you to design and build a complete, functional, visually beautiful, interactive web application that teaches me how to play electric guitar from having absolutely zero guitar experience to becoming a comfortable, independent intermediate guitarist.

You have creative freedom to make thoughtful product decisions, but I want you to take the educational quality, technical functionality, and visual design of this application extremely seriously.

This is a personal project that I intend to use regularly over the coming months and potentially years. Build it with the same level of care that you would put into a polished commercial product.

The website should function as my:

- Personal guitar instructor
- Structured learning curriculum
- Daily practice companion
- Interactive fretboard explorer
- Technique coach
- Ear training instructor
- Music theory reference
- Practice journal
- Guitar toolkit
- Progress tracker
- Personalized learning system

I want to be able to open this application every day, pick up my electric guitar, and immediately know exactly what I should practice, how to practice it, why I'm practicing it, and how to determine whether I'm improving.

I should rarely have to leave the website to figure out how to complete a lesson.

Do not simply create a landing page or a static educational website with articles. Build a genuinely usable educational application with meaningful interactivity, real functionality, coherent progression, and substantial instructional content.

---

## 2. Understand who I am as a student

Before designing the curriculum, understand my specific musical background.

### My experience

- I recently purchased an electric guitar.
- I have absolutely zero prior guitar-playing experience.
- I played violin for approximately 15 years.
- I have substantial experience as a musician.
- I believe I have a well-developed musical ear.
- I am comfortable with the idea of pitch, rhythm, musical phrasing, dynamics, and intonation.
- I likely have a faster-than-average understanding of musical concepts.
- I have experience developing muscle memory through deliberate practice.
- I understand that learning an instrument requires repetition and patience.
- I am physically unfamiliar with the guitar.
- I have no established guitar technique.
- I do not yet know how to navigate the fretboard.
- I do not know guitar-specific terminology, equipment, techniques, or notation.
- I may have gaps in my music theory knowledge, especially regarding harmony, chord construction, and improvisation.

### How this should influence the teaching

Treat me as an experienced musician who is learning a completely new instrument.

Do not assume that I am a beginner in every aspect of music.

Do not waste my time with unnecessarily elementary explanations of things such as:

- What music is
- What a note is
- What a beat is
- The existence of different pitches
- Basic rhythmic notation
- The difference between high and low notes

However, do not assume that because I played violin for 15 years, I automatically understand every aspect of advanced music theory.

Give me the option to quickly demonstrate knowledge and skip material I already understand.

Provide expandable explanations and optional refreshers for musical concepts.

Focus heavily on the areas where my existing musical experience will transfer poorly or where I may have developed habits that could interfere with guitar technique.

### Explicitly incorporate violin-to-guitar comparisons

Throughout the curriculum, include occasional dedicated sections called something like **From Violin to Guitar**.

Explain relevant connections and differences, including:

- Violin tuning in fifths versus guitar tuning primarily in fourths
- The irregular major-third interval between the G and B strings
- Fretted versus fretless instruments
- How frets change the relationship between finger placement and intonation
- Left-hand thumb positioning
- Finger independence
- Finger numbering conventions
- Why guitarists often use four fingers across four frets
- How guitar positions differ from violin positions
- Shifting between positions
- Alternate picking compared with alternating bow directions
- String crossings
- The relationship between bow articulation and pick articulation
- How guitar vibrato differs mechanically from violin vibrato
- How guitar bends require deliberate and measurable changes in pitch
- Why guitarists must actively silence unwanted strings
- How sustain differs between bowed and plucked instruments
- How the same note can exist in several different places on the guitar
- How chord shapes introduce new physical demands
- How harmonic thinking may differ from playing a predominantly melodic instrument
- How to leverage my existing ear to develop guitar-specific skills

Use these comparisons when they genuinely clarify something.

Avoid forcing violin analogies into every single lesson.

Identify potential negative transfer from my violin background and help me recognize it early.

Assume that I may progress quickly through auditory and conceptual exercises while needing considerably more time to develop physical guitar technique.

The platform should accommodate that difference.

---

## 3. Define what success looks like

My objective is to go from zero guitar experience to being genuinely comfortable playing electric guitar.

I do not expect to become a professional guitarist solely through this website.

By the end of the core curriculum, I want to be able to:

### Instrument familiarity

- Pick up my guitar and hold it comfortably.
- Understand every major part of the instrument.
- Tune my guitar accurately and independently.
- Understand standard guitar tuning.
- Understand the basic operation of my amplifier.
- Understand what my guitar's knobs, switches, and pickups do.
- Produce a clean, intentional sound.
- Understand the fundamentals of creating different electric guitar tones.
- Identify when something may be wrong with my instrument or setup.

### Physical technique

- Fret notes cleanly without excessive pressure.
- Hold and use a guitar pick comfortably.
- Play individual strings accurately.
- Perform consistent alternate picking.
- Cross strings efficiently.
- Coordinate my fretting and picking hands.
- Mute unwanted strings.
- Play cleanly at slow and moderate tempos.
- Recognize and reduce unnecessary tension.
- Shift between different areas of the fretboard.
- Develop reliable finger independence.
- Use basic expressive guitar techniques.

### Rhythm guitar

- Play common open chords.
- Transition smoothly between chords.
- Play common major and minor barre chords.
- Play power chords confidently.
- Understand movable chord shapes.
- Play multiple strumming patterns.
- Maintain steady rhythm.
- Play with a metronome.
- Play along with backing tracks.
- Understand basic syncopation.
- Perform common chord progressions.
- Accompany another musician.

### Lead guitar

- Play basic melodies.
- Learn and perform riffs.
- Understand the minor and major pentatonic scales.
- Understand and navigate the major scale.
- Play basic blues vocabulary.
- Perform hammer-ons and pull-offs.
- Perform slides.
- Execute controlled bends.
- Develop expressive guitar vibrato.
- Improvise simple musical phrases over chord progressions.
- Understand how to target chord tones.
- Begin connecting different fretboard positions.

### Musical independence

- Read guitar tablature.
- Understand guitar chord diagrams.
- Understand common guitar notation.
- Locate notes across the fretboard.
- Understand how chords and scales relate.
- Recognize common harmonic progressions.
- Learn appropriate music by ear.
- Work through a piece of music independently.
- Diagnose common technical mistakes.
- Design my own practice sessions.
- Have enough confidence to sit down with my guitar and simply enjoy playing.

The website should continuously orient me toward these outcomes.

---

# 4. Overall product experience

I want the application to feel like a combination of:

- A beautifully designed music production application
- An intelligent private music teacher
- A structured educational platform
- A focused daily practice environment
- An interactive musical instrument

Take inspiration from the qualities of products such as:

- Duolingo for approachable progression
- Yousician for interactive musical feedback
- Fender Play for structured guitar instruction
- JustinGuitar for practical teaching
- Soundslice for interactive notation
- Functional Ear Trainer for ear training
- Ableton for professional music software aesthetics
- Linear and Raycast for product design polish
- Apple applications for clarity and thoughtful interaction
- Strava for meaningful progress visualization

Develop an original product identity and design language.

Avoid directly copying any existing product.

The application should feel mature, intentional, personal, premium, and musical.

I do not want it to feel like a children's educational game, a generic online course platform, or an administrative dashboard.

Make me feel like I have my own personal guitar studio.

---

# 5. Visual design direction

## Overall aesthetic

Create a sophisticated, dark-themed interface inspired by modern audio equipment, high-end electric guitars, recording studios, and professional creative software.

The application should feel:

- Immersive
- Calm
- Focused
- Premium
- Modern
- Musical
- Tactile
- Intentional
- Slightly technical
- Highly readable

I want a strong visual identity without unnecessary decoration.

### Suggested color palette

Use a carefully considered palette with colors similar to:

- Deep charcoal or near-black backgrounds
- Slightly lighter graphite surfaces
- Warm off-white primary text
- Muted gray secondary text
- Warm amber, gold, or electric orange as the primary accent
- Subtle green for successful performance
- Muted red for errors
- Carefully selected secondary colors for musical information

Potential starting values:

```css
--background: #101011;
--surface: #19191B;
--surface-raised: #222225;
--border: #303034;
--text-primary: #F5F3EE;
--text-secondary: #A1A1A8;
--accent: #F5A442;
--success: #62C99A;
--error: #E87575;
```

You may adjust these colors to create a better overall visual system.

Avoid overwhelming the interface with neon colors.

Avoid excessive gradients, excessive glassmorphism, giant shadows, unnecessary floating elements, and decorative visual noise.

Use color meaningfully.

### Typography

Use excellent typography.

Consider fonts such as:

- Inter
- Geist
- DM Sans
- Manrope
- IBM Plex Sans
- IBM Plex Mono
- JetBrains Mono

Use a monospaced font selectively for:

- BPM values
- Fret numbers
- Guitar tablature
- Timers
- Note names
- Musical measurements
- Technical data

Create a strong and consistent typographic hierarchy.

### Layout

The application should have a persistent, intuitive navigation system.

On desktop, consider a refined left sidebar with a main content area.

On mobile, implement an appropriate responsive navigation system.

Make the interface comfortable to use when my hands are occupied holding a guitar.

Important controls should be large, easy to find, and easy to activate.

Prioritize the information that matters during practice.

Avoid making every section look like a grid of identical cards.

Use deliberate spacing, visual hierarchy, typography, and negative space to distinguish different types of content.

### Animations and microinteractions

Implement thoughtful animations such as:

- Smooth page transitions
- Subtle progress animations
- Animated fretboard highlights
- Pulsing metronome indicators
- Responsive tuner movement
- Animated note detection
- Smooth chord transitions
- Interactive string vibrations
- Countdown animations
- Subtle success feedback
- Practice session completion transitions

Animations should communicate information or improve usability.

Respect reduced-motion preferences.

Avoid anything that interferes with musical timing or concentration.

---

# 6. Core application navigation

Build the following primary sections.

| Section | Purpose |
|---|---|
| Home | Personalized overview and next recommended action |
| Learn | Complete structured guitar curriculum |
| Practice | Guided and custom practice sessions |
| Fretboard | Interactive guitar fretboard explorer |
| Chords | Interactive chord dictionary and trainer |
| Scales | Scale visualization and practice |
| Ear Training | Listening and pitch exercises |
| Repertoire | Musical exercises and pieces to learn |
| Tools | Tuner, metronome, audio tools, and utilities |
| Progress | Statistics, achievements, and skill development |
| Journal | Practice notes, reflections, and recordings |
| Settings | Instrument preferences and personalization |

You may reorganize these sections if you can create a more intuitive information architecture.

Do not bury core practice functionality behind several layers of navigation.

---

# 7. Home dashboard

The home dashboard should answer one question immediately.

**What should I do with my guitar today?**

When I open the website, I should see a thoughtful summary of my learning journey.

## Main dashboard features

### Today's practice

Make this the most prominent section.

Show:

- Recommended practice duration
- Today's primary learning objective
- A breakdown of exercises
- Estimated time for each exercise
- Relevant skills
- Recommended starting tempo
- My previous performance
- A prominent Start Practice button

Example:

> **Today's Session — 30 minutes**
>
> Develop clean string crossings and smoother chord transitions.
>
> - 3 min — Tune and check posture
> - 5 min — Finger coordination
> - 5 min — Alternate picking
> - 7 min — Em to G transitions
> - 7 min — Musical application
> - 3 min — Review and reflection

Allow me to change the amount of time I have available.

Include quick options for:

- 5 minutes
- 10 minutes
- 15 minutes
- 20 minutes
- 30 minutes
- 45 minutes
- 60 minutes
- Custom duration

Automatically adapt the session while preserving its most important learning objectives.

### Continue learning

Show:

- Current learning phase
- Current module
- Current lesson
- Lesson progress
- Next recommended lesson
- Upcoming milestones
- Estimated completion time

### Skills currently developing

Show a compact overview of my current strengths and weaknesses.

Possible skills include:

- Fretting accuracy
- Picking accuracy
- Finger independence
- Chord transitions
- Rhythm
- String muting
- Fretboard knowledge
- Ear training
- Expression
- Improvisation

Only display meaningful assessments based on actual activity, self-assessment, or measured performance.

Do not generate fictional skill scores.

### Recent activity

Show:

- Practice time this week
- Recent lessons completed
- Recent exercises
- Personal bests
- Current practice consistency
- Notes from my previous session

### Quick tools

Provide immediate access to:

- Tune guitar
- Open metronome
- Explore fretboard
- Look up chord
- Start free practice
- Start ear training

### Daily musical insight

Include a small, optional daily teaching insight relevant to my current level.

For example:

> Try gradually reducing your fretting pressure until the note begins to buzz. Then add just enough pressure to restore a clear sound. This helps you discover how little force you actually need.

These insights should be practical and contextual.

---

# 8. Build a complete, structured guitar curriculum

This is the most important part of the entire application.

I want a carefully designed curriculum with genuine educational depth.

Do not create a beautiful interface that contains three example lessons and a collection of empty placeholders.

Create enough instructional material for months of meaningful practice.

Organize the curriculum into phases, modules, lessons, exercises, review sessions, and milestone assessments.

Each phase should introduce new skills while continuing to reinforce previously learned skills.

Progression should be based primarily on demonstrated comfort and competence.

Allow me to explore ahead without forcing me to complete every previous activity.

Include recommended prerequisites.

Give me realistic estimates for how long a phase might take while making it clear that progression varies significantly between individuals.

Design the following curriculum as a minimum foundation.

---

## PHASE 0 — Meet Your Electric Guitar

**Goal:** Become comfortable with the physical instrument, equipment, and setup.

### Module 0.1 — Anatomy of the electric guitar

Teach me about:

- Headstock
- Tuning machines
- Nut
- Neck
- Fretboard
- Frets
- Fret markers
- Strings
- Body
- Bridge
- Saddles
- Pickups
- Pickup selector
- Volume controls
- Tone controls
- Output jack
- Strap buttons
- Tremolo systems, where applicable

Include an interactive labeled guitar illustration.

Allow me to hover over or select each component.

Explain:

- What it is
- What it does
- Why it matters
- How I interact with it
- What I should avoid doing as a beginner

Support different common electric guitar configurations where practical.

### Module 0.2 — Getting sound from the guitar

Teach me:

- How to connect my guitar to an amplifier
- How to safely establish a comfortable listening volume
- How to use a clean tone
- What gain does
- What volume does
- What bass, middle, and treble controls do
- How pickup selection affects tone
- What distortion and overdrive are
- What reverb and delay are
- Why excessive distortion can make practice harder to evaluate
- Why unwanted string noise becomes particularly noticeable with gain
- How headphone practice works
- What an audio interface is
- How to recognize common sources of unwanted noise

Include interactive sound demonstrations where possible.

Provide beginner-friendly starting points for common amplifier controls while explaining that different amplifiers respond differently.

### Module 0.3 — Holding the guitar

Teach:

- Seated playing posture
- Standing playing posture
- Strap adjustment
- Guitar neck angle
- Shoulder relaxation
- Wrist positioning
- Thumb placement
- Forearm positioning
- How to avoid gripping the neck excessively
- How to keep the instrument stable

Include diagrams with different viewing angles where helpful.

Explain which aspects vary between people's bodies and instruments.

Do not present one rigid posture as universally correct.

### Module 0.4 — Guitar strings and tuning

Teach:

- The six strings
- String numbering
- Thickest versus thinnest string
- Standard tuning
- Open strings
- Fret numbering
- How to use a tuner
- How tuning machines affect pitch
- How to tune carefully
- Why guitars go out of tune
- Alternate tuning as a future concept

Standard tuning, from lowest to highest pitch:

| String | Note | Frequency at A4 = 440 Hz |
|---|---|---:|
| 6 | E2 | 82.41 Hz |
| 5 | A2 | 110.00 Hz |
| 4 | D3 | 146.83 Hz |
| 3 | G3 | 196.00 Hz |
| 2 | B3 | 246.94 Hz |
| 1 | E4 | 329.63 Hz |

Include a working interactive tuner directly within the lesson.

Include a visual comparison between violin tuning and guitar tuning.

### Module 0.5 — Your first intentional sound

Teach me how to:

- Hold a pick
- Pluck an open string
- Play a downstroke
- Play an upstroke
- Control attack
- Allow a note to sustain
- Deliberately stop a note
- Play individual strings without accidentally hitting adjacent strings
- Produce different dynamics

End the phase with a small interactive assessment.

---

## PHASE 1 — Foundational Guitar Mechanics

**Goal:** Produce clean individual notes and develop basic coordination between both hands.

### Topics

- Guitar finger numbering
- Fret placement
- Fretting immediately behind the fret
- Minimum effective fretting pressure
- Finger curvature
- Left-hand independence
- Relaxed thumb placement
- Picking hand positioning
- Downstrokes
- Upstrokes
- Alternate picking
- String crossing
- Synchronization between both hands
- Unwanted string noise
- Basic fretting-hand muting
- Basic picking-hand muting
- Reading guitar tablature
- Reading rhythm alongside tablature
- Basic position shifts
- Playing familiar intervals on a single string
- Playing simple original melodies

### Required exercises

Include interactive versions of:

- Open-string accuracy exercises
- Single-string note placement
- One-finger fretting exercises
- Two-finger coordination exercises
- Three-finger coordination exercises
- Four-finger coordination exercises
- 1-2-3-4 chromatic patterns
- 4-3-2-1 descending patterns
- Carefully selected finger permutations
- Adjacent-string alternate picking
- Basic string-skipping drills
- Simple rhythmic subdivisions
- Controlled note duration
- Play-and-release drills
- Minimum fretting pressure exercises
- Basic position shifts

Introduce these progressively.

Do not immediately prescribe unnecessarily difficult finger stretches.

Allow exercises to begin higher on the neck where the fret spacing is smaller.

Emphasize clean tone, comfort, and accuracy before speed.

### Phase assessment

I should be able to:

- Identify all six strings.
- Tune independently.
- Read simple tablature.
- Fret notes with reasonable consistency.
- Play a short single-note exercise in time.
- Alternate pick slowly.
- Move between adjacent strings.
- Recognize excessive tension.
- Play a short original melody.

---

## PHASE 2 — Open Chords and Rhythm Guitar

**Goal:** Begin playing recognizable harmonic progressions and accompanying music.

### Introduce open chords progressively

Include:

- Em
- Am
- E
- A
- D
- C
- G
- Dm
- A simplified F chord
- E7
- A7
- D7
- Common suspended chords

Choose a pedagogically sensible introduction order.

For every chord, explain:

- Finger placement
- Finger numbers
- Strings to avoid
- Strings to play
- Open strings
- Root note
- Chord tones
- Why the chord has its particular sound
- Common fingering alternatives
- Common mistakes
- How to check each string individually
- How to transition into and out of the chord

### Teach chord transitions

Include:

- Anchor fingers
- Guide fingers
- Efficient finger movement
- Preparing the next shape
- Maintaining rhythm while changing chords
- Reducing excessive finger movement
- Transition repetition drills
- One-minute chord-change challenges
- Accuracy-focused chord changes
- Transitions within musical progressions

### Teach rhythm guitar

Include:

- Quarter-note strumming
- Eighth-note strumming
- Sixteenth-note subdivisions
- Downstrums
- Upstrums
- Continuous rhythmic hand movement
- Accents
- Rests
- Muted strums
- Syncopation
- Dynamics
- Maintaining tempo
- Strumming with a drummer or backing track
- Different time signatures

### Teach common progressions

Include examples of:

- I–IV–V
- I–V–vi–IV
- vi–IV–I–V
- ii–V–I
- Basic minor-key progressions
- Twelve-bar blues

Explain how the same progression moves between keys.

Connect the chord shapes to harmonic function.

### Phase assessment

I should be able to:

- Play several common open chords cleanly.
- Transition between them without long pauses.
- Maintain a simple strumming pattern.
- Play a complete basic accompaniment.
- Understand the harmonic structure of what I am playing.

---

## PHASE 3 — The Electric Guitar Experience

**Goal:** Learn the techniques and sounds that make electric guitar especially enjoyable.

This phase should feel exciting and musically rewarding.

### Topics

- Power chords
- Root and fifth relationships
- Two-string power chords
- Three-string power chords
- Movable power chord shapes
- Sixth-string roots
- Fifth-string roots
- Palm muting
- Fretting-hand muting
- Distortion control
- Playing with overdrive
- Basic rock rhythms
- Riff construction
- Percussive playing
- Slides
- Hammer-ons
- Pull-offs
- Basic string bending
- Basic guitar vibrato
- Sustaining notes
- Dynamic control
- Playing cleanly with gain

### Original musical material

Create a library of original riffs in various styles:

- Classic rock
- Alternative rock
- Indie
- Blues rock
- Pop punk
- Hard rock
- Funk
- Clean atmospheric guitar
- Basic metal rhythm guitar

Each riff should target a specific technical concept.

Include interactive tablature, audio playback, tempo adjustment, looping, and breakdowns.

Make exercises feel like real music as early as possible.

---

## PHASE 4 — Understanding the Fretboard

**Goal:** Develop a functional mental map of the guitar.

My violin experience should be particularly useful here.

### Topics

- Notes on each open string
- Chromatic movement
- Semitone relationships
- Whole tones
- Natural notes
- Sharps and flats
- The twelfth-fret repetition
- Octave shapes
- Unison notes across different strings
- Fourth-based tuning
- The G-to-B string exception
- Intervals on a single string
- Intervals across adjacent strings
- Locating root notes
- Sixth-string note memorization
- Fifth-string note memorization
- Connecting fretboard regions
- Understanding positions
- Mapping melodies across strings

### Interactive learning activities

Include:

- Find the note
- Name the note
- Find all instances of a note
- Identify an interval
- Find an octave
- Match equivalent pitches
- Recreate a melody in a different position
- Identify fretboard patterns
- Timed note recognition
- Untimed exploration
- Play a note detected through the microphone

Allow me to focus on specific strings or fret ranges.

Develop genuine fretboard understanding instead of relying exclusively on memorized shapes.

---

## PHASE 5 — Scales, Melody, and Lead Guitar

**Goal:** Become comfortable playing melodic material and beginning to improvise.

### Topics

- Minor pentatonic scale
- Major pentatonic scale
- Relationship between major and minor pentatonic
- Blues scale
- Major scale
- Natural minor scale
- Scale degrees
- Root notes
- Octave relationships
- Connecting scale positions
- Pentatonic positions
- Horizontal movement
- Vertical movement
- Playing scales musically
- Rhythmic variation
- Sequencing
- Melodic motifs
- Call and response
- Playing by ear
- Improvisation
- Chord-tone targeting
- Phrasing and silence

### Avoid teaching scales as purely mechanical patterns

For each scale, include:

- Interval formula
- Notes in the selected key
- Fretboard visualization
- Audio demonstration
- Fingering suggestions
- Root-note identification
- Relationships to chords
- Multiple positions
- Original melodic exercises
- Improvisation prompts
- Backing-track applications

Start improvisation early using limited note choices.

For example:

- Improvise with two notes.
- Create a phrase using three notes.
- Repeat a phrase with a different rhythm.
- Resolve a phrase to the root.
- Target a chord tone when the harmony changes.
- Leave deliberate space between phrases.

Help me develop the connection between my musical imagination and the fretboard.

---

## PHASE 6 — Barre Chords and Harmonic Freedom

**Goal:** Become comfortable playing chords throughout the neck and in unfamiliar keys.

### Topics

- Partial barre chords
- Full barre chords
- Efficient index-finger placement
- Thumb positioning
- Reducing unnecessary hand tension
- E-shaped major barre chords
- E-shaped minor barre chords
- A-shaped major barre chords
- A-shaped minor barre chords
- Movable seventh chords
- Root-note identification
- Chord inversions
- Triads
- Major and minor triad shapes
- Chord voicings
- Suspended chords
- Added-note chords
- Dominant seventh chords
- Major seventh chords
- Minor seventh chords
- Introduction to the CAGED system
- Transposition
- Using a capo

Introduce barre chords gradually.

Provide alternatives for days when my hands are fatigued.

Give practical troubleshooting advice when individual strings are muted or buzzing.

---

## PHASE 7 — Expression and Intermediate Technique

**Goal:** Develop a more expressive and deliberate electric guitar sound.

### Topics

- Half-step bends
- Whole-step bends
- Bend accuracy
- Bend release
- Pre-bends
- Supported bends
- Guitar vibrato
- Vibrato speed
- Vibrato width
- Legato
- Hammer-on and pull-off combinations
- Slides into notes
- Slides out of notes
- Double stops
- Basic hybrid picking
- Natural harmonics
- Introductory artificial harmonics where appropriate
- Dynamic articulation
- Pick attack
- String skipping
- Advanced muting
- Rhythmic accents
- Playing with different tones
- Developing expressive phrasing

Make pitch accuracy particularly important during bending exercises.

Use interactive pitch visualization to connect this with my violin-trained ear.

Avoid pushing speed at the expense of control.

---

## PHASE 8 — Becoming an Independent Guitarist

**Goal:** Learn how to continue developing without relying entirely on a prescribed curriculum.

### Topics

- Learning music by ear
- Identifying chord progressions
- Transcribing short melodies
- Breaking difficult music into sections
- Creating practice loops
- Diagnosing technical weaknesses
- Creating a personal practice schedule
- Preparing a complete performance
- Playing with backing tracks
- Recording myself
- Evaluating recordings
- Improvising over unfamiliar progressions
- Basic songwriting
- Constructing riffs
- Developing chord progressions
- Playing with other musicians
- Understanding musical arrangements
- Maintaining a growing repertoire

### Final capstone activities

Include projects such as:

1. Perform a complete original rhythm guitar arrangement.
2. Learn an original melody entirely by ear.
3. Record a clean chord progression.
4. Improvise a short solo over a backing track.
5. Create an original guitar riff.
6. Transpose a progression into several keys.
7. Prepare a personal performance combining rhythm and lead guitar.
8. Create a four-week independent practice plan.

After the core curriculum, allow me to continue into optional specialization paths.

---

# 9. Optional specialization paths

Once I have developed foundational skills, let me explore more focused areas of guitar.

Potential paths include:

- Blues guitar
- Classic rock
- Modern rock
- Indie guitar
- Alternative rock
- Funk rhythm guitar
- Metal rhythm guitar
- Metal lead guitar
- Jazz fundamentals
- Neo-soul guitar
- Pop accompaniment
- Fingerstyle electric guitar
- Improvisation
- Music theory for guitarists
- Ear training
- Songwriting
- Guitar recording and production
- Guitar tone design

Allow me to select my musical interests during onboarding.

Use those preferences to personalize exercises, original musical examples, tones, and recommended practice activities without removing essential foundational skills.

---

# 10. Design a consistent, excellent lesson experience

Every lesson should have an intentional educational structure.

## Lesson header

Include:

- Lesson title
- Phase and module
- Difficulty
- Estimated duration
- Required prior skills
- Equipment needed
- Learning objectives
- Relevant skills
- Progress indicator

## Section 1 — What you are learning

Give a concise explanation of the concept.

Explain why the skill matters in real guitar playing.

Where appropriate, provide an audio example of the result I am working toward.

## Section 2 — Demonstration

Provide one or more of:

- Interactive diagrams
- Accurate SVG illustrations
- Animated fretboards
- Picking direction indicators
- Finger placement diagrams
- Hand-position illustrations
- Slow audio demonstrations
- Normal-speed audio demonstrations
- Original short videos if available and appropriate

Do not include fake video players, irrelevant stock imagery, or broken embedded media.

If high-quality video is unavailable, provide genuinely useful diagrams and interactive demonstrations instead.

## Section 3 — Step-by-step instructions

Explain exactly how to perform the technique.

Assume I have never physically attempted it.

Be specific about:

- Which hand to use
- Which finger to use
- Which string to play
- Which fret to press
- Where the finger should contact the string
- What the picking hand should do
- What sound I should expect
- What I should feel
- What to avoid

## Section 4 — Common mistakes

Include realistic mistakes for that particular lesson.

For every mistake provide:

- What the mistake sounds or feels like
- Likely causes
- How to diagnose it
- How to correct it
- A targeted corrective exercise

## Section 5 — Guided exercise

Include a fully interactive exercise with:

- Play and pause
- Audio demonstration
- Count-in
- Adjustable tempo
- Looping
- Visual indicators
- Repetition count
- Optional microphone feedback
- Clear completion criteria

## Section 6 — Musical application

Give me a short musical example that makes use of the newly learned skill.

I should understand how the exercise translates into actual music.

## Section 7 — Self-assessment

Ask practical questions such as:

- Can you perform this without excessive tension?
- Are all intended notes ringing clearly?
- Are unwanted strings silent?
- Can you maintain a steady pulse?
- Can you repeat the exercise several times consistently?
- Can you perform it without staring at your fretting hand constantly?

Allow me to choose:

- I am struggling.
- I can do it slowly.
- I can do it with occasional mistakes.
- I can do it consistently.
- I feel comfortable applying it musically.

## Section 8 — Next steps

Based on my performance, recommend:

- Repeat the current exercise
- Reduce tempo
- Practice a corrective exercise
- Move to the next lesson
- Schedule a review
- Apply the skill in a musical piece

---

# 11. Interactive fretboard engine

Build a highly polished, reusable, interactive guitar fretboard component.

This should be one of the most impressive features of the application.

It should be used throughout lessons, exercises, scale visualization, chord diagrams, quizzes, and ear training.

## Visual requirements

Create an accurate representation of a six-string electric guitar fretboard.

Include:

- Six strings
- Nut
- Frets
- Fret numbers
- Fret markers
- Double markers at the twelfth fret
- Appropriate string thickness differences
- Open-string labels
- Realistic fret spacing as an optional view
- A schematic evenly spaced educational view
- Configurable fret range
- Support for common 21-, 22-, and 24-fret guitars
- Right-handed and left-handed display
- Horizontal layout
- Responsive mobile layout

Default to standard guitar diagram conventions with the high E string at the top in horizontal diagrams.

Clearly label orientation to avoid confusion.

### Interactive functionality

Allow me to:

- Click any note to hear it.
- See its note name.
- See its octave.
- See its frequency.
- See its string and fret.
- Highlight identical pitches.
- Highlight all notes sharing the same pitch class.
- Highlight selected intervals.
- Select a root note.
- Display a chosen scale.
- Display a chosen chord.
- Display chord tones within a scale.
- Display scale degrees.
- Display finger numbers.
- Hide note names.
- Hide selected notes.
- Focus on selected strings.
- Focus on selected frets.
- Compare different positions.
- Animate a sequence of notes.
- Hear a sequence at an adjustable tempo.
- Show suggested fingerings.

### Visualization modes

Include:

- Note names
- Scale degrees
- Intervals
- Finger numbers
- Root notes
- Chord tones
- Blank fretboard
- Quiz mode
- Live detected pitch

Use a clear visual hierarchy.

Root notes should be immediately distinguishable.

Avoid relying exclusively on color.

### Musical correctness

Calculate fretboard notes dynamically from tuning and fret number.

Do not manually hardcode every note position.

Support correct musical spelling where possible, such as displaying F♯ or G♭ according to the selected musical context.

Use a centralized music theory engine shared across the application.

---

# 12. Working guitar tuner

Build a genuinely functional chromatic guitar tuner using microphone input.

The tuner should work directly in the browser.

## Features

- Microphone access
- Automatic pitch detection
- Chromatic mode
- Standard guitar tuning mode
- Manual string selection
- Live note display
- Live frequency display
- Cents deviation
- Flat/sharp indication
- Clear centered tuning indicator
- Stable tuning visualization
- Adjustable A4 reference frequency
- Reference tone playback
- Noise threshold
- Signal-strength indicator
- Input device selection where supported
- Clear microphone permission handling
- Helpful troubleshooting when no signal is detected

### Design

Create a visually satisfying tuner with a smooth, responsive needle or horizontal pitch meter.

Make it obvious when the note is:

- Significantly flat
- Slightly flat
- In tune
- Slightly sharp
- Significantly sharp

The display should remain readable from a distance while I am holding my guitar.

### Technical requirements

Use an appropriate pitch detection approach such as:

- YIN
- McLeod Pitch Method
- A robust autocorrelation implementation
- Another well-supported pitch detection library

Account for:

- Guitar harmonics
- Background noise
- Low-frequency detection
- Pitch instability during note attack
- Octave errors
- Signal decay
- Insufficient signal confidence

Use sensible smoothing without making the tuner feel sluggish.

Avoid simplistic implementations that merely display the loudest FFT bin.

The tuner must respect microphone privacy.

Do not upload audio without explicit permission.

Provide useful functionality even if microphone permission is denied.

---

# 13. Interactive metronome

Build a professional-quality digital metronome.

## Core functionality

- Adjustable BPM
- BPM range of approximately 30–300
- Tap tempo
- Start and stop
- Count-in
- Beat accent
- Configurable accent patterns
- Time signatures
- Subdivisions
- Triplets
- Swing settings
- Volume control
- Different click sounds
- Visual beat indicator
- Keyboard shortcuts
- Full-screen mode

### Supported time signatures

Include at least:

- 2/4
- 3/4
- 4/4
- 6/8
- 9/8
- 12/8
- Custom configurations

Make the beat unit and subdivision behavior explicit.

### Advanced practice modes

Include:

- Increase tempo after a selected number of successful repetitions
- Increase tempo every selected number of measures
- Gradual tempo reduction
- Silent measures
- Alternating audible and silent measures
- Click only on selected beats
- Randomly omitted beats
- Polyrhythmic exercises where practical
- Practice ladders
- Tempo targets

### Technical implementation

Use accurate Web Audio scheduling.

Do not rely solely on ordinary JavaScript timers for musical timing.

Synchronize visual animation to the audio clock.

Ensure tempo controls work reliably during playback.

Make the metronome available throughout the application without losing my current lesson.

---

# 14. Interactive guitar tablature player

Build a reusable interactive guitar tablature and notation player.

This should support lessons, exercises, riffs, and repertoire.

## Display

Include:

- Six-line guitar tablature
- Correct string ordering
- Fret numbers
- Measure lines
- Rhythmic values
- Rests
- Chord stacks
- Picking direction
- Finger numbers
- Optional standard music notation
- Current playback position
- Musical annotations

Support common guitar techniques such as:

- Hammer-ons
- Pull-offs
- Slides
- Bends
- Vibrato
- Muted notes
- Palm muting
- Ties
- Sustained notes
- Harmonics

Use a suitable library such as alphaTab or VexFlow if it fits the implementation.

### Playback controls

Allow:

- Play
- Pause
- Restart
- Tempo adjustment
- Slow playback
- Loop selection
- Measure selection
- Repeat count
- Count-in
- Metronome toggle
- Solo guitar playback
- Backing-track playback
- Independent volume controls
- Synchronized fretboard visualization
- Follow-along mode
- Practice without demonstration audio

Highlight the currently playing note or chord.

Allow me to click a measure and begin practicing from that point.

Make the timing data shared between the audio engine, notation, and fretboard so they remain synchronized.

The tablature should be educationally accurate and readable.

Avoid relying on plain ASCII tablature when a proper interactive rendering is possible.

---

# 15. Chord library and trainer

Build a comprehensive interactive chord library.

## Chord dictionary

Allow me to select:

- Root note
- Chord quality
- Position
- Open or movable shape
- Difficulty
- String set
- Alternate voicings
- Inversions where relevant

Support at least:

- Major
- Minor
- Dominant seventh
- Major seventh
- Minor seventh
- Sus2
- Sus4
- Add9
- Power chords
- Diminished
- Augmented
- Major sixth
- Minor sixth

### Every chord should show

- Chord name
- Interactive chord diagram
- Finger placement
- Finger numbers
- Muted strings
- Open strings
- Barre information
- Root notes
- Note names
- Interval formula
- Audio playback
- Arpeggiated playback
- Suggested fingering
- Difficulty
- Common mistakes
- Related chords
- Musical applications

Ensure chord diagrams are physically playable.

Do not generate arbitrary combinations of theoretically correct notes and assume they form a practical chord shape.

Use curated and validated voicings.

### Chord transition trainer

Allow me to select two or more chords.

Generate a practice session that displays the current chord and upcoming chord.

Include:

- Adjustable tempo
- Number of beats per chord
- Visual countdown
- Metronome
- Transition counter
- One-minute mode
- Accuracy self-assessment
- Session history
- Personal bests
- Recommended next transitions

Identify transitions that I consistently find difficult.

Schedule those transitions more frequently.

---

# 16. Scale explorer and scale trainer

Create an interactive scale explorer built on the fretboard engine.

Allow me to choose a root note, scale type, and position.

Support at least:

- Major
- Natural minor
- Major pentatonic
- Minor pentatonic
- Blues
- Harmonic minor
- Melodic minor, with conventions explained
- Dorian
- Phrygian
- Lydian
- Mixolydian
- Locrian
- Chromatic

Prioritize beginner-relevant scales in the curriculum.

For every scale, show:

- Scale name
- Formula
- Notes
- Scale degrees
- Intervals
- Root notes
- Fretboard positions
- Suggested fingerings
- Related chords
- Relative or parallel scales
- Typical musical use
- Original example phrases
- Audio demonstration

### Practice modes

Include:

- Ascending
- Descending
- Ascending and descending
- Groups of three
- Groups of four
- Thirds
- Selected intervals
- Random note order
- Root-note targeting
- String restrictions
- Position shifting
- Call and response
- Improvisation challenges

Allow me to practice with a metronome and optional microphone feedback.

---

# 17. Real-time microphone feedback

This is a feature I particularly want you to invest in.

Where technically feasible, the application should listen to my guitar through my microphone or audio interface and provide useful feedback.

Start with reliable monophonic note detection.

## Single-note feedback

When an exercise expects me to play a particular note, identify:

- Expected note
- Detected note
- Pitch accuracy
- Whether the pitch is higher or lower than expected
- Timing relative to the expected beat
- Note onset
- Approximate note duration where reliable
- Detection confidence

Display helpful feedback such as:

- Correct note
- One semitone too high
- One semitone too low
- Correct pitch, slightly early
- Correct pitch, slightly late
- Insufficient signal
- Try playing one string at a time
- The note may have been detected an octave higher

Allow me to choose between:

### Wait-for-me mode

The exercise waits until I play the correct note.

This is ideal for learning unfamiliar material.

### Follow-the-tempo mode

The exercise continues at the selected tempo.

This is ideal for rhythm and performance practice.

### Free-play mode

Show detected notes and pitch information without a prescribed exercise.

### Bend training mode

Show a live pitch graph with:

- Starting note
- Target pitch
- Current pitch
- Cents deviation
- Bend trajectory
- Sustain
- Release

Allow me to practice bending up to a target pitch and matching a previously played reference note.

### Vibrato training mode

Where sufficiently reliable, visualize:

- Pitch variation
- Approximate vibrato width
- Approximate vibrato rate
- Pitch center
- Consistency

Explain the musical interpretation of the measurement.

Do not treat one vibrato shape as universally correct.

## Important accuracy limitations

Do not pretend that microphone pitch detection can identify everything about my technique.

A microphone generally cannot reliably determine:

- Which finger I used
- Which string I used when the pitch exists in multiple places
- My hand posture
- Whether I am using the correct picking direction
- Whether an individual joint is tense
- Every note in a distorted chord
- Whether my physical technique is correct

Never fabricate these observations.

Distinguish measured feedback from instructional suggestions.

If reliable polyphonic chord recognition is technically difficult, support arpeggiated chord checking and self-assessment.

Only implement full chord recognition if the results are sufficiently reliable and tested.

Include input calibration and latency compensation.

Ensure reference tones and backing tracks do not automatically register as successful user performances.

Recommend headphones when appropriate.

Provide a complete manual practice experience for users who cannot or do not want to use a microphone.

---

# 18. Ear training specifically for guitar

Create an ear training section that takes advantage of my existing musical background.

I want to develop a strong relationship between what I hear, what I imagine, and what I can play on the guitar.

## Ear training categories

### Pitch matching

- Hear a note and reproduce it on the guitar.
- Match a reference pitch.
- Match notes across different strings.
- Identify whether a note is sharp or flat.
- Reproduce target pitches using bends.

### Interval recognition

- Ascending intervals
- Descending intervals
- Harmonic intervals
- Interval identification
- Interval reproduction on the fretboard

### Chord recognition

- Major versus minor
- Triads
- Suspended chords
- Seventh chords
- Chord inversions
- Basic chord progressions
- Harmonic function

### Melodic reproduction

- Hear short original melodies.
- Reproduce them on the guitar.
- Gradually increase phrase length.
- Introduce rhythmic variation.
- Transpose melodies into different keys.
- Reproduce phrases in different fretboard positions.

### Rhythm training

- Repeat a rhythm.
- Identify rhythmic subdivisions.
- Recognize syncopation.
- Play along with a rhythmic pattern.
- Maintain time through silent measures.

### Functional ear training

- Identify scale degrees in a tonal context.
- Resolve unstable notes.
- Find the tonic.
- Identify chord tones.
- Identify common harmonic movements.
- Reproduce phrases relative to a tonal center.

### Adaptive difficulty

Provide an optional initial assessment.

If I already demonstrate strong interval recognition, allow me to move quickly to reproducing those intervals physically on the fretboard.

The goal is to connect my ear to my hands.

---

# 19. Backing tracks and interactive jam studio

Create a section where I can practice playing music in a more realistic context.

Build a collection of original backing tracks or a procedural accompaniment engine.

## Features

Allow me to configure:

- Key
- Tempo
- Time signature
- Chord progression
- Musical style
- Loop length
- Count-in
- Instrument mix
- Playback volume

Possible accompaniment instruments:

- Drums
- Bass
- Rhythm guitar
- Piano
- Electric piano
- Ambient pads

Allow individual instruments to be muted.

### Musical styles

Include original accompaniment patterns for:

- Blues
- Rock
- Pop
- Indie
- Funk
- Ballad
- Basic jazz
- Alternative rock
- Simple acoustic-style accompaniment

### During playback

Show:

- Current chord
- Next chord
- Beat position
- Measure number
- Progression timeline
- Suggested scales
- Current chord tones
- Fretboard highlights
- Common target notes
- Optional improvisation prompts

Allow me to hide guidance when I want to practice independently.

Use original musical material, properly licensed assets, or suitable public-domain material.

Do not reproduce copyrighted melodies or recordings without appropriate authorization.

Audio should be musically coherent and pleasant enough to practice with regularly.

---

# 20. Repertoire and musical application

I want to feel like I am learning to play music from the beginning.

Create a repertoire section filled with original exercises, riffs, short etudes, chord accompaniments, and complete beginner-friendly compositions.

Organize them by:

- Difficulty
- Genre
- Technique
- Tempo
- Length
- Required chords
- Required scales
- Learning phase
- Musical objective

Each piece should include:

- Title
- Description
- Difficulty
- Required techniques
- Recommended tempo
- Interactive tablature
- Optional staff notation
- Audio demonstration
- Backing track where appropriate
- Section breakdown
- Practice loops
- Suggested fingering
- Common difficulties
- Progress tracking

Provide pieces that genuinely sound musical.

Include short, satisfying original riffs that can be learned early.

Also support a personal repertoire library where I can manually add music I am learning elsewhere.

Allow me to:

- Add a title and artist
- Add my own notes
- Add a reference link
- Import files I have the right to use
- Enter or edit tablature
- Create practice sections
- Set tempo targets
- Track difficult measures
- Save recordings
- Mark performance readiness

Give me the ability to organize my repertoire into stages:

- Want to learn
- Currently learning
- Can play slowly
- Can play at tempo
- Performance ready
- Needs review
- Archived

---

# 21. Intelligent daily practice generator

Create a personalized practice planning engine.

I should be able to tell the website how much time I have, and it should generate a sensible, well-balanced session.

The generator should consider:

- Current curriculum phase
- Completed lessons
- Skills recently introduced
- Skills requiring review
- Recent mistakes
- Previous self-assessments
- Practiced tempos
- Accuracy history
- Recent practice time
- Personal musical interests
- Fatigue or discomfort
- Exercises I enjoy
- Exercises I frequently skip
- My personal goals

### Example 15-minute session

| Activity | Duration |
|---|---:|
| Tuning and posture | 1 min |
| Coordination warm-up | 3 min |
| Current technique | 4 min |
| Chord or rhythm practice | 3 min |
| Musical application | 3 min |
| Reflection | 1 min |

### Example 30-minute session

| Activity | Duration |
|---|---:|
| Tuning and preparation | 2 min |
| Warm-up | 4 min |
| Technical exercise | 6 min |
| Current lesson | 6 min |
| Rhythm or chord practice | 5 min |
| Repertoire | 5 min |
| Reflection | 2 min |

### Example 60-minute session

| Activity | Duration |
|---|---:|
| Preparation | 3 min |
| Warm-up | 5 min |
| Technique | 10 min |
| Current lesson | 10 min |
| Rhythm guitar | 7 min |
| Ear training | 5 min |
| Repertoire | 10 min |
| Improvisation | 7 min |
| Reflection | 3 min |

Adapt allocations based on the individual session.

Include short breaks when appropriate.

### Practice principles

- Reinforce previous skills.
- Introduce manageable amounts of new material.
- Avoid excessive repetitive strain.
- Prioritize quality over speed.
- Balance technical work with music.
- Include deliberate practice.
- Encourage occasional free exploration.
- Avoid making every session identical.
- Avoid punishing users for missing days.
- Provide shorter recovery sessions after breaks.

Give me the ability to regenerate a session, replace an exercise, rearrange activities, or create my own routine.

---

# 22. Dedicated practice mode

When I start a practice session, enter a focused interface designed specifically for having a guitar in my hands.

Minimize distractions.

Display only the information I currently need.

## Practice mode interface

Include:

- Current exercise
- Current objective
- Time remaining
- Session progress
- Exercise instructions
- Large interactive notation
- Fretboard visualization
- Metronome
- Tempo controls
- Repetition counter
- Microphone status
- Current pitch feedback
- Upcoming exercise
- Pause and resume
- Repeat exercise
- Skip exercise
- Finish session

### Hands-free usability

Implement keyboard controls such as:

| Shortcut | Action |
|---|---|
| Space | Play or pause |
| Left arrow | Previous section |
| Right arrow | Next section |
| Up arrow | Increase tempo |
| Down arrow | Decrease tempo |
| R | Restart exercise |
| L | Toggle loop |
| M | Toggle metronome |
| F | Toggle full screen |
| Escape | Exit focused mode |

Avoid activating shortcuts while typing into form fields.

Make controls compatible with common keyboard-emulating foot pedals where practical.

Provide optional countdowns and automatic progression.

Keep the screen awake during active practice when supported and enabled.

When a session is interrupted, preserve its current state.

---

# 23. Adaptive learning and spaced repetition

Design an intelligent system that helps me retain what I learn.

Track individual skills independently.

Possible skill states:

- Unseen
- Introduced
- Learning
- Developing
- Comfortable
- Consistent
- Needs review

Do not treat completing a lesson as proof of mastery.

Consider:

- Recent accuracy
- Number of successful attempts
- Highest comfortable tempo
- Consistency across sessions
- Self-reported difficulty
- Days since last practice
- Performance in musical contexts
- Whether the skill has been applied independently

### Example progression logic

If I complete an exercise with strong accuracy, good self-reported technique, and consistent timing across multiple repetitions, suggest a small tempo increase.

If I perform poorly:

- Suggest reducing the tempo.
- Break the exercise into smaller sections.
- Offer corrective exercises.
- Identify the particular notes or transitions causing difficulty where evidence permits.
- Schedule the exercise again.

If I have not practiced something for a while, include a review session.

Use spaced repetition where appropriate for:

- Fretboard notes
- Chord recognition
- Interval recognition
- Music theory
- Chord shapes
- Scale knowledge

Use physical skill retention and performance-based review for motor techniques.

Explain why a particular exercise is being recommended.

Make the recommendation logic transparent.

The application should remain functional without requiring a paid AI API.

Use a well-designed deterministic recommendation engine as the foundation.

---

# 24. Progress tracking and analytics

Create a beautiful and meaningful progress section.

I want to see tangible evidence that I am improving.

## General statistics

Track:

- Total active practice time
- Practice time today
- Weekly practice time
- Monthly practice time
- Number of sessions
- Lessons completed
- Exercises completed
- Practice consistency
- Current learning phase
- Skills introduced
- Skills developing
- Repertoire progress

### Visualizations

Include:

- Practice calendar heatmap
- Weekly practice chart
- Monthly practice chart
- Skill progression charts
- Tempo progression over time
- Accuracy history
- Chord transition improvements
- Curriculum progress
- Practice category distribution
- Ear training improvements
- Fretboard knowledge map

### Meaningful performance metrics

Examples include:

- Clean chord transitions per minute
- Comfortable alternate-picking tempo at a specified subdivision
- Note identification accuracy
- Average fretboard response time
- Timing deviation
- Bend pitch accuracy
- Number of chords played comfortably
- Number of musical pieces completed

Always include the context necessary to interpret a metric.

For example, 100 BPM quarter notes and 100 BPM sixteenth notes represent very different technical demands.

Do not combine incomparable results.

Allow me to view historical results and personal bests.

### Motivation

Include tasteful milestones and achievements such as:

- First clean note
- First completed practice session
- First chord
- First smooth chord transition
- First complete riff
- First week of practice
- First barre chord
- First improvisation
- First full performance
- First accurate whole-step bend

Keep gamification restrained.

Avoid manipulative streak mechanics or making me feel guilty for taking a rest day.

---

# 25. Practice journal and recording studio

Include a personal practice journal.

After a session, allow me to record:

- What I practiced
- What improved
- What felt difficult
- What I enjoyed
- What I should focus on next time
- Physical comfort
- Motivation
- Personal observations
- Questions
- Goals

Automatically include session information so I do not have to re-enter it.

### Recording functionality

Where supported, allow me to record audio directly in the browser.

Include:

- Record
- Stop
- Playback
- Rename
- Delete
- Download
- Associate with an exercise
- Associate with a lesson
- Add notes
- Compare recordings from different dates
- Simple waveform visualization
- Playback speed adjustment where practical

Store recordings locally by default.

Be clear about storage limits.

Allow me to export recordings.

Do not upload recordings or microphone audio without explicit permission.

Provide a way to compare early recordings with later ones to hear my improvement.

---

# 26. Guitar troubleshooting and technique clinic

Create a searchable troubleshooting section.

I should be able to describe a problem and receive practical guidance.

Include common issues such as:

- My strings are buzzing.
- My notes sound muted.
- My chords sound muddy.
- My fingers accidentally touch neighboring strings.
- My pick keeps slipping.
- I keep hitting the wrong string.
- I cannot change chords quickly.
- I lose the rhythm when changing chords.
- My barre chords do not ring clearly.
- My bends are consistently flat.
- My vibrato feels unnatural.
- I generate excessive string noise.
- I cannot synchronize my hands.
- I cannot play without looking at the fretboard.
- My guitar goes out of tune.
- My amplifier is making noise.
- My fretting hand becomes fatigued quickly.
- My wrist feels uncomfortable.
- My fingertips hurt.
- I sound messy when using distortion.
- I feel like I am not improving.

For each problem, include:

- Likely causes
- Diagnostic steps
- Relevant diagrams
- Simple corrective exercises
- Related lessons
- When the problem may relate to guitar setup
- When to consult a guitar technician or in-person teacher

Treat physical discomfort responsibly.

Distinguish ordinary adjustment to a new instrument from pain, numbness, tingling, or persistent discomfort.

Never encourage me to push through pain.

Avoid diagnosing medical conditions.

Recommend stopping and obtaining appropriate professional advice when necessary.

---

# 27. Personalization and onboarding

When I first open the website, provide a short, polished onboarding experience.

Do not make onboarding unnecessarily long.

Preconfigure my known background.

### Default profile

- Instrument — Electric guitar
- Guitar experience — Complete beginner
- Previous instrument — Violin
- Previous musical experience — Approximately 15 years
- Musical ear — Self-reported strong
- Music reading — Experienced, subject to confirmation
- Guitar tablature — Beginner
- Guitar-specific technique — Beginner
- Goal — Comfortable independent guitarist
- Default tuning — Standard E

Ask me only for relevant additional information.

### Personalization questions

- Do you play right-handed or left-handed?
- What type of electric guitar do you have?
- How many frets does it have, if known?
- What amplifier or audio equipment do you use?
- What genres are you interested in?
- What guitarists or styles inspire you?
- What do you most want to be able to play?
- How much time do you usually have to practice?
- How many days per week would you like to practice?
- Would you prefer a structured or flexible learning experience?
- Do you want microphone feedback?
- Would you like optional music theory refreshers?
- Do you prefer tablature, standard notation, or both?

Allow me to skip any question.

Provide a short optional musical assessment.

Do not use strong musical assessment results to automatically skip essential physical guitar fundamentals.

End onboarding by generating my first personalized practice session.

---

# 28. My very first session

Pay particular attention to the first 30 minutes of using the website.

I want an excellent first-time experience.

Assume I have just taken my guitar out and have no idea what to do.

The first session should guide me through something like the following.

## Minute 0–3 — Get comfortable

- Hold the guitar.
- Adjust posture.
- Identify the strings.
- Check my hands and shoulders.
- Understand how to stabilize the instrument.

## Minute 3–7 — Get sound

- Connect the guitar if necessary.
- Establish a clean tone.
- Set a comfortable volume.
- Pluck a string.
- Understand sustain.

## Minute 7–12 — Tune

- Open the interactive tuner.
- Identify each string.
- Tune each string.
- Hear reference pitches.
- Understand the tuning layout.

## Minute 12–17 — Play open strings

- Hold the pick.
- Play downstrokes.
- Play upstrokes.
- Navigate individual strings.
- Stop strings intentionally.

## Minute 17–22 — Fret the first notes

- Place a finger behind a fret.
- Play a note.
- Experiment with pressure.
- Move between nearby frets.
- Hear chromatic movement.

## Minute 22–27 — Play something musical

Teach me a simple original single-string melody or riff.

Use:

- Interactive tablature
- Audio reference
- Animated fretboard
- Slow tempo
- Optional microphone input
- Looping

Let me experience the satisfaction of playing actual music.

## Minute 27–30 — Finish and reflect

- Review what I learned.
- Identify one thing that improved.
- Identify one thing to practice next time.
- Save my session.
- Preview the next lesson.

Allow this session to take longer if tuning, equipment setup, or physical technique requires additional time.

My first experience should leave me excited to practice again.

---

# 29. Music theory teaching philosophy

Since I already have significant musical experience, integrate music theory into practical guitar applications.

Teach concepts when they become relevant.

For example:

- Explain intervals while exploring fretboard relationships.
- Explain chord construction while learning open chords.
- Explain inversions while learning alternate chord voicings.
- Explain scale degrees while improvising.
- Explain functional harmony while playing chord progressions.
- Explain transposition while moving barre chords.
- Explain tonal resolution while constructing phrases.

Provide optional deeper explanations.

Include a searchable reference section covering:

- Intervals
- Enharmonic equivalents
- Major and minor scales
- Key signatures
- Circle of fifths
- Chord construction
- Diatonic harmony
- Roman numeral analysis
- Chord inversions
- Seventh chords
- Relative major and minor
- Modes
- Secondary dominants as an advanced topic
- Common chord progressions
- Cadences
- Voice leading
- Guitar notation symbols

Where possible, make these concepts interactive.

For example, when I change a major chord into a minor chord, visually show and audibly demonstrate the lowered third.

Let me manipulate notes and hear the theoretical result.

---

# 30. Audio quality and sound design

Audio is a central feature of this application.

Invest significant effort in making it sound good.

I do not want every guitar demonstration to sound like a generic sine wave.

Use an appropriate combination of:

- High-quality, properly licensed guitar samples
- Sample-based instruments
- Physical modeling
- Karplus–Strong synthesis
- Web Audio API
- Tone.js
- Carefully designed original procedural sound
- Appropriate audio processing

Ensure that I can hear the distinction between:

- Clean electric guitar
- Muted notes
- Palm-muted notes
- Sustained notes
- Chords
- Arpeggios
- Different dynamics
- Bends
- Slides
- Vibrato
- Overdriven tones

Provide reasonable approximations when a fully realistic sound is unavailable.

Prioritize pitch accuracy, timing, and clarity.

### Audio controls

Include:

- Master volume
- Demonstration volume
- Metronome volume
- Backing-track volume
- Instrument volume
- Mute buttons
- Output selection where supported
- Input selection where supported
- Latency calibration

Avoid sudden loud sounds.

Initialize browser audio in response to an appropriate user interaction.

Provide clear feedback when browser audio restrictions prevent playback.

All musical examples should be original, properly licensed, public domain where appropriate, or supplied by the user.

---

# 31. Technical architecture

Use a modern, reliable technology stack.

Choose the best architecture for the application while prioritizing maintainability, performance, and the ability to run locally.

A suggested stack includes:

### Frontend

- React
- TypeScript
- Vite or Next.js
- Tailwind CSS or another maintainable styling approach
- Accessible UI primitives
- Lucide icons or a similarly coherent icon system
- Motion for purposeful transitions
- SVG for fretboards and diagrams
- Canvas where necessary for high-frequency visualization

### Audio

- Web Audio API
- AudioWorklet where appropriate
- Tone.js where useful
- A tested pitch detection implementation
- Accurate audio scheduling
- Appropriate music notation libraries

### State management

Use a predictable state management approach.

Potential options include:

- Zustand
- React Context
- Reducers
- Another lightweight, maintainable solution

### Persistence

The application should work without requiring an account.

Use:

- IndexedDB for structured local data and audio recordings
- Local storage for lightweight preferences

Consider optional future backend support for synchronization between devices.

Do not require a paid backend, AI subscription, or third-party account for core functionality.

### Architecture requirements

Organize the application into reusable components and independent systems.

Potential structure:

```text
src/
  app/
  components/
    layout/
    fretboard/
    chords/
    notation/
    audio/
    practice/
    lessons/
    charts/
    shared/
  features/
    dashboard/
    curriculum/
    practice/
    tuner/
    metronome/
    fretboard/
    chords/
    scales/
    ear-training/
    repertoire/
    progress/
    journal/
    settings/
  content/
    phases/
    modules/
    lessons/
    exercises/
    riffs/
    compositions/
    troubleshooting/
  lib/
    music-theory/
    audio-engine/
    pitch-detection/
    scheduling/
    practice-generator/
    assessment/
    persistence/
  hooks/
  stores/
  types/
  utils/
  tests/
```

Adapt this structure as necessary.

Avoid creating one giant component containing the entire application.

Keep curriculum content separate from rendering logic.

Make it easy to add new lessons, exercises, chords, and musical examples.

---

# 32. Design a structured content engine

Create reusable data models for the educational material.

The curriculum should be data-driven.

For example, a lesson might conceptually look like:

```typescript
interface Lesson {
  id: string;
  title: string;
  phaseId: string;
  moduleId: string;
  description: string;
  estimatedMinutes: number;
  difficulty: number;
  prerequisites: string[];
  learningObjectives: string[];
  skillIds: string[];
  sections: LessonSection[];
  exercises: string[];
  commonMistakes: Mistake[];
  assessment: Assessment;
  reviewRecommendations: ReviewRule[];
  violinConnections?: string[];
}
```

An exercise might look like:

```typescript
interface Exercise {
  id: string;
  title: string;
  description: string;
  instructions: string[];
  skillIds: string[];
  type: ExerciseType;
  difficulty: number;
  defaultTempo: number;
  minimumTempo: number;
  targetTempo?: number;
  timeSignature: [number, number];
  subdivision: string;
  events: MusicalEvent[];
  completionCriteria: CompletionCriteria;
  commonMistakes: Mistake[];
  variations: ExerciseVariation[];
}
```

A musical event should be capable of representing:

- Note pitch
- String
- Fret
- Start time
- Duration
- Finger
- Picking direction
- Articulation
- Technique
- Dynamics
- Chord grouping

Use a consistent musical timing representation.

Support rests and simultaneous notes.

Ensure the same underlying musical data can drive:

- Audio playback
- Tablature
- Standard notation
- Fretboard visualization
- Interactive feedback
- Performance assessment

Create validation tests that identify incorrect or inconsistent educational content.

---

# 33. Data ownership, privacy, and offline support

This is a personal learning application.

My data should remain accessible to me.

Include:

- Local-first data storage
- Automatic progress saving
- Practice history persistence
- Export all progress as JSON
- Import previous progress
- Export practice history as CSV
- Recording downloads
- Optional backup reminders
- Safe data migration between application versions
- Clear reset progress controls with confirmation

Do not lose my progress when I refresh the page.

Do not silently reset my data when updating the application.

Where practical, make the website installable as a Progressive Web App.

Support offline access to:

- Downloaded lessons
- Practice routines
- Fretboard
- Chord dictionary
- Scale explorer
- Metronome
- Previously cached audio
- Locally stored progress

Explain browser storage limitations when relevant.

Microphone functionality should operate locally wherever possible.

Stop microphone access when it is no longer needed.

---

# 34. Responsive design and device support

I may use this application on:

- A laptop placed on a desk
- A desktop monitor
- An iPad on a music stand
- A phone next to my guitar
- An external display

Design for all these scenarios.

### Desktop

Take advantage of horizontal space for:

- Interactive fretboard
- Tablature
- Lesson content
- Practice controls
- Side-by-side demonstrations
- Audio visualizations

### Tablet

Optimize for:

- Music stand use
- Touch interaction
- Landscape orientation
- Large controls
- Readable notation
- Comfortable viewing distance

### Mobile

Ensure:

- No broken layouts
- No inaccessible controls
- No clipped dialogs
- Usable fretboard navigation
- Readable chord diagrams
- Large tap targets
- Appropriate horizontal scrolling for notation
- Clear microphone feedback

Do not simply shrink the desktop interface onto a small screen.

Design appropriately for each form factor.

---

# 35. Accessibility and usability

Follow strong accessibility practices.

Include:

- Keyboard navigation
- Visible focus indicators
- Sufficient contrast
- Semantic HTML
- Accessible labels
- Screen reader support where practical
- Reduced motion support
- Scalable typography
- Non-color-based feedback
- Clear error messages
- Large interactive targets
- Accessible audio controls

Include explanatory tooltips for unfamiliar guitar-specific symbols.

Never assume a beginner understands abbreviations such as BPM, TAB, PM, or CAGED without an explanation being available.

---

# 36. Educational content quality requirements

The quality of instruction is just as important as the quality of engineering.

Write thoughtful, complete instructional content.

Avoid shallow descriptions such as:

> Place your fingers on the chord and practice until comfortable.

Instead, write practical instructions such as:

> Place your middle finger on the second fret of the A string and your ring finger on the second fret of the D string. Keep both fingertips close to the second fret wire without resting directly on it. Play each string individually, starting with the low E. Check that the open G string rings clearly. If it sounds muted, your ring finger may be touching it. Try adjusting the angle of that fingertip before increasing pressure.

Every lesson should provide concrete physical guidance.

Every exercise should clearly explain its purpose.

Every technical term should be introduced in an understandable context.

Verify important guitar instruction against reputable educational resources when browsing is available.

Use original explanations and educational material.

Avoid copying entire lessons from existing guitar courses.

When different legitimate approaches exist, explain the tradeoffs.

Do not make unsupported claims about the single correct technique.

---

# 37. Minimum content targets

Aim to provide enough genuine content for approximately three to six months of regular beginner practice, with the ability to progress at an individual pace.

As an initial full-product target, aim for:

| Content type | Target |
|---|---:|
| Core curriculum phases | 9 |
| Learning modules | 35+ |
| Fully written lessons | 90+ |
| Interactive technical exercises | 120+ |
| Chord voicings | 75+ |
| Scale types | 12+ |
| Original beginner riffs | 25+ |
| Original musical studies | 15+ |
| Backing-track patterns | 15+ |
| Ear training exercise types | 12+ |
| Troubleshooting guides | 25+ |
| Milestone assessments | 9+ |
| Daily practice templates | 15+ |

These are content depth targets.

Do not artificially inflate these numbers through trivial duplication.

Do not count transposing the same exercise into 12 keys as 12 entirely different exercises.

Do not create hundreds of nearly identical lessons using generic templates.

Every core lesson should serve a clear educational purpose.

Use parameterized exercise generation where it makes musical and pedagogical sense.

Prioritize a genuinely complete beginner experience before expanding advanced features.

---

# 38. Quality assurance and testing

Test the application thoroughly.

Do not assume that because the application compiles, it works.

## Functional testing

Verify:

- All navigation links work.
- Every visible button has an appropriate function.
- Lessons load correctly.
- Exercises can be started and completed.
- Progress saves correctly.
- Practice sessions resume correctly.
- Audio starts and stops reliably.
- Metronome timing is stable.
- Tempo changes work correctly.
- Tuner permissions are handled.
- Microphone tracks are stopped appropriately.
- Chord diagrams match the intended notes.
- Scale diagrams display correct notes.
- Tablature matches playback.
- Fretboard notes are accurate.
- Dark mode remains readable.
- Mobile layouts work.
- Keyboard shortcuts work.
- Data export and import work.
- Empty states are meaningful.
- Error states are recoverable.

## Music theory testing

Write automated tests for:

- Standard guitar tuning
- Fret-to-note conversion
- Note-to-frequency conversion
- MIDI note conversion
- Interval calculation
- Scale construction
- Chord construction
- Octave relationships
- G-to-B string tuning exception
- Chord voicing validation
- Transposition
- Rest durations
- Musical event timing
- Fretboard boundaries

## Audio testing

Where possible, test pitch detection using generated signals and representative guitar recordings.

Test:

- Low E detection
- High E detection
- Different octaves
- Slightly sharp notes
- Slightly flat notes
- Background noise
- Harmonic-rich signals
- Silence
- Note decay
- Multiple simultaneous notes
- Input latency

Do not claim live microphone accuracy that has not actually been tested.

Clearly describe any limitations.

## Visual testing

Use browser automation or available browser tools to inspect the running application.

Review important pages at multiple viewport sizes.

Check for:

- Overflow
- Misaligned elements
- Unreadable text
- Broken SVG diagrams
- Incorrect fretboard orientation
- Overlapping notes
- Poor contrast
- Excessive empty space
- Unnecessarily dense layouts
- Broken touch interactions
- Inconsistent typography
- Unpolished loading states

Take screenshots and evaluate the application critically.

Improve the visual result before declaring the task complete.

---

# 39. Development priorities and execution plan

This is a substantial application.

Build it systematically and thoroughly.

Prioritize the following implementation order while maintaining a coherent product.

## Stage 1 — Foundation

- Application architecture
- Design system
- Navigation
- Music theory engine
- Data models
- Persistence
- Audio foundation

## Stage 2 — Essential learning experience

- Onboarding
- Home dashboard
- Curriculum browser
- Lesson player
- First practice session
- Fully written foundational lessons
- Interactive fretboard
- Chord diagrams
- Metronome
- Tuner

## Stage 3 — Interactive practice

- Tablature player
- Practice session engine
- Audio demonstrations
- Exercise looping
- Pitch detection
- Note-by-note feedback
- Chord transition trainer
- Scale trainer

## Stage 4 — Curriculum depth

- Remaining curriculum phases
- Expanded exercises
- Original musical pieces
- Milestone assessments
- Troubleshooting guides
- Violin-specific educational content

## Stage 5 — Personalization

- Adaptive practice recommendations
- Skill tracking
- Spaced repetition
- Ear training
- Progress analytics
- Personal goals
- Journal

## Stage 6 — Advanced functionality

- Recording
- Backing tracks
- Jam studio
- Bend visualization
- Vibrato visualization
- Repertoire management
- Offline support
- Data backup

## Stage 7 — Refinement

- Full functional testing
- Responsive layout improvements
- Audio quality improvements
- Performance optimization
- Accessibility improvements
- Content validation
- Visual polish

These stages describe a development sequence.

They are not permission to stop after completing only the first stage.

Continue implementing the application through the entire requested scope as far as the environment permits.

If context or execution limits become an issue, maintain a persistent implementation checklist, document completed work accurately, and leave a clear continuation point.

Avoid spending the entire development process planning or building infrastructure without delivering a usable application.

---

# 40. Non-negotiable requirements

I want to explicitly emphasize the following:

1. Do not build only a landing page.
2. Do not build only a visual prototype.
3. Do not create fake functionality.
4. Do not include buttons that do nothing.
5. Do not use placeholder instructional content.
6. Do not generate fictional progress data and present it as mine.
7. Do not use simulated microphone detection while claiming it is real.
8. Do not fabricate performance statistics.
9. Do not require paid APIs for essential functionality.
10. Do not make authentication mandatory.
11. Do not overload the interface with unnecessary gamification.
12. Do not assume my violin experience automatically makes me physically proficient on guitar.
13. Do not treat me as someone who has never encountered music.
14. Do not prioritize speed over clean physical technique.
15. Do not neglect rhythm guitar in favor of lead guitar.
16. Do not teach scales exclusively as memorized geometric patterns.
17. Do not rely entirely on external videos for instruction.
18. Do not create an endless collection of educational articles without interactive practice.
19. Do not hide the most useful tools behind unnecessary navigation.
20. Do not leave the application in a broken or partially untested state.
21. Do not make the website visually resemble a generic AI-generated SaaS dashboard.
22. Do not sacrifice educational correctness for technical convenience.
23. Do not sacrifice usability for impressive visual effects.
24. Do not imply that audio analysis can fully evaluate physical technique.
25. Do not declare features complete unless they genuinely work.

When a feature cannot be implemented reliably, communicate its limitations and implement the most useful honest alternative.

---

# 41. Definition of done

The application should be considered successful when I can do all of the following:

1. Open the application without creating an account.
2. Complete a personalized onboarding experience.
3. Understand what I should practice today.
4. Learn how to hold and operate my electric guitar.
5. Tune my guitar using a working browser tuner.
6. Learn how to fret and pick individual notes.
7. Follow a structured interactive lesson.
8. Hear an example of what I should play.
9. Follow synchronized tablature and fretboard visualizations.
10. Practice at different tempos.
11. Loop difficult musical sections.
12. Receive useful microphone feedback for single-note exercises.
13. Practice without microphone access.
14. Learn and explore guitar chords.
15. Practice chord transitions.
16. Explore notes, scales, and intervals on the fretboard.
17. Complete a personalized daily practice session.
18. Save my progress automatically.
19. Return the next day and receive an appropriate recommendation.
20. Track my improvement over time.
21. Record and review my playing.
22. Practice with original backing tracks.
23. Complete ear training exercises.
24. Understand how my violin experience relates to guitar.
25. Find help when something sounds or feels wrong.
26. Learn complete musical exercises.
27. Progress through a substantial beginner-to-intermediate curriculum.
28. Export and retain my personal learning data.
29. Use the application comfortably across desktop, tablet, and mobile.
30. Begin developing the independence to learn music on my own.

---

# 42. What I expect you to deliver

Build the actual application in the available development environment.

I expect:

- Complete source code
- A working development environment
- A polished user interface
- Functional navigation
- Real instructional content
- Reusable musical components
- Working audio functionality
- Persistent progress tracking
- Meaningful interactive exercises
- Responsive layouts
- Automated tests for critical functionality
- Clear setup instructions
- A README
- A concise explanation of architectural decisions
- An accurate summary of implemented features
- An honest list of any remaining limitations

If you have access to a terminal, use it.

If you can install dependencies, install the necessary dependencies.

If you can run the website, run it.

If you can inspect the website in a browser, inspect it.

If you can test user interactions, test them.

If you discover bugs, fix them.

Make sensible implementation decisions independently.

Avoid repeatedly asking me to choose between trivial technical options.

If important information about my guitar or musical preferences is missing, make it configurable through onboarding.

Start with a small amount of planning, then move directly into implementation.

---

# 43. Final creative direction

Above everything else, remember the purpose of this application.

I recently purchased an electric guitar because I want to experience the joy of learning a new instrument.

I already know what it feels like to become proficient at an instrument after years of playing violin.

I understand the value of deliberate practice.

I understand that proficiency takes time.

What I need is direction, structure, visual understanding, useful feedback, and a consistent reason to pick up the guitar every day.

I want this website to remove the friction between wanting to practice and actually practicing.

I want to open it after a long day, grab my guitar, press one button, and have a productive and enjoyable practice session ready for me.

I want difficult concepts to become intuitive through visualization.

I want to hear improvement.

I want to see improvement.

I want to understand why I am improving.

I want to develop the ability to translate the music I hear in my head into something I can play with my hands.

Every feature you build should ultimately serve that objective.

Make this feel like a personal guitar education platform that was designed specifically for me.

**Build something that makes me genuinely excited to pick up my guitar tomorrow.**

Begin building now.
