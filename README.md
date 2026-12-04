# Interview Prep Hub

A free study app for senior Java backend interviews. It covers data structures, algorithms, Spring Boot, concurrency, system design, SQL, Kafka, microservices and banking, with flashcards, a timed quiz and printable cheat sheets.

**Live app:** https://chahid404.github.io/interview-prep-hub/

![The dashboard: overall readiness, five counts and the twelve tracks with their progress](docs/dashboard.png)

## What is inside

| Content | Count |
| --- | --- |
| Tracks | 12 |
| Concept cards, each with a question, an answer, key points and a tip | 130 |
| Live-coding problems with Java solutions, complexity and edge cases | 20 |
| Flashcards | 33 |
| Quiz questions | 24 |

Tracks: data structures, algorithms, Spring Boot and Java, Java concurrency, design patterns, coding problems, SQL and databases, system design, message brokers, microservices, banking and finance, and behavioral interviews.

![The coding problems track: problem cards with difficulty, examples and complexity](docs/problems.png)

## Features

- Mark concepts as learned and problems as solved. Progress saves in your browser (`localStorage`), with no account and no server.
- Search everything with <kbd>/</kbd>. Jump to a track with <kbd>g</kbd> and a letter, for example <kbd>g</kbd> <kbd>d</kbd> for data structures.
- Flashcards with shuffle and "review again".
- A timed quiz with a score per track.
- Light and dark themes.
- Works on phones: the sidebar becomes a menu.

## Run it locally

There is no build step. It is plain HTML, CSS and JavaScript.

```bash
git clone https://github.com/chahid404/interview-prep-hub.git
cd interview-prep-hub
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk also works.

## Add your own profile

The dashboard can show your resume wins, and the Behavioral track can hold your own STAR stories.

1. Copy `js/data/profile.js` to `js/data/profile.local.js`.
2. Fill in your name, your measured wins and your stories.

Git ignores `profile.local.js`, so your stories stay on your machine. The app loads it only when you run it locally.

## Project structure

```
index.html            the app shell and every view
css/tokens.css        colour, type, spacing and motion tokens
css/base.css          base rules: focus, selection, reduced motion
css/styles.css        components and views
js/app.js             routing, rendering, progress, search, quiz
js/data/*.js          the content, one file per track
js/data/profile.js    the example profile (copy it to profile.local.js)
```

## Add or fix content

Each track is one file in `js/data/`. A concept is an object with `id`, `topic`, `title`, `q`, `a`, `points`, and optional `code`, `complexity`, `tip` and `followup`. Copy an existing concept, change it, and reload the page. Pull requests with corrections are welcome.

## Licence

[MIT](LICENSE)
