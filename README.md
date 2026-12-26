# SAT Vocab Studio

Flashcards, a roadmap, reading passages with quizzes, grammar drills and 60-second sprint games for SAT vocabulary.
Everything is a static website: all words, passages and articles are stored in `src/data/*.json`, and progress is saved
in your browser (`localStorage`). No server, no API keys, no AI calls.

## Run on your computer
```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # outputs the website to dist/
```

## Put it online for free (GitHub Pages)
1. Create a new repository on GitHub and upload all files from this folder (keep the `.github` folder).
2. In the repository open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to the `main` branch. After about a minute your site is at `https://<your-username>.github.io/<repository-name>/`.

## Edit the content
- Words and sets: `src/data/vocabData.json`
- Reading passages and quizzes: `src/data/passagesData.json`
- Articles: `src/data/articlesData.json`
- Grammar questions: `src/data/grammarData.json`
