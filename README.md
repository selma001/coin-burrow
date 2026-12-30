# Coin Burrow

A cute pixel art desktop app for tracking a monthly salary and where it goes. A hamster guards a coin jar that shows how much is left.

![Coin Burrow month screen](design/screenshots/month.png)

- Salary that carries forward, a savings goal, and how much you can spend per day
- Spending by category, search, editing with undo, and repeating entries
- A **For Mom and Dad** card: set a monthly amount for each, then press **Give**. It counts as spent only once you do.
- A year view and CSV export
- Private and offline: no account, no tracking, no network use

The numbers in the pictures are made up.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm start
```

| Command | What it does |
|---|---|
| `npm test` | Tests the money rules and safe saving |
| `npm run test:app` | Drives the real app and saves pictures to `test-output/` |
| `npm run dist` | Builds the Windows installer into `dist/` |

## Your data

Everything is in `%APPDATA%\Coin Burrow\coin-burrow-data.json`, with one backup beside it. It is never stored in this repository, and uninstalling the app leaves it in place.

## Credits

The font is [Jersey 20](src/ui/assets/fonts/OFL-LICENSE.txt), under the SIL Open Font License. The design brief and approved screens are in [design/](design/).
