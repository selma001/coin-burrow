# Coin Burrow

A cute pixel art desktop app for tracking a monthly salary and where it goes. A hamster guards a coin jar that shows how much is left.

| Pink | Blue |
|---|---|
| ![Coin Burrow in pink](docs/pink.png) | ![Coin Burrow in blue](docs/blue.png) |

## Install it

You need a Windows 10 or 11 computer. It's free, and there is no account to make.

1. **[Download Coin Burrow](https://github.com/selma001/coin-burrow/releases/latest/download/Coin-Burrow-Setup.exe)** (about 120 MB). If your browser warns you about the file, choose **Keep**.
2. Open `Coin-Burrow-Setup.exe` from your Downloads folder.
3. Windows may say **"Windows protected your PC"**. This appears because the app isn't signed with a paid certificate. If you downloaded it from the link above, click **More info**, then **Run anyway**.
4. Wait a few seconds. The app opens by itself and puts a hamster icon on your Desktop.
5. Type your name, pick **Pink** or **Blue**, and click **Let's go**.
6. Click **Set my salary**, and you're ready.

![The welcome screen, asking for a name and a theme](docs/welcome.png)

**To change your name or theme later:** open **Settings** in the app.

**When you get paid,** on any day, press **I got paid**. Confirm the last amount or type the new one, and pick which month it's for. The app also reminds you around the end of the month. If you choose **Not yet**, it asks again the next time you open it.

**To mute it:** press the speaker button at the top, or Ctrl+M. In **Settings** you can switch the music, the sounds and the pixel cursor on or off separately.

**To update:** download it again from the same link and open it. Your numbers stay.

**To remove it:** open Windows **Settings > Apps > Installed apps**, find Coin Burrow and choose **Uninstall**. Your numbers stay on the computer. To erase them too, delete the folder `%APPDATA%\Coin Burrow`.

**Mac or Linux:** there is no download for these yet.

## What it does

- Calls you by your name, in a pink or blue theme
- An **I got paid** button for any day your salary arrives, a savings goal, and how much you can spend per day
- Spending by category, search, editing with undo, and repeating entries
- A **For Mom and Dad** card: set a monthly amount for each, then press **Give**. It counts as spent only once you do.
- A year view and CSV export
- A quiet lullaby, small click sounds and pixel cursors, with a mute button
- Private and offline: no account, no tracking, no network use

The numbers in the pictures are made up.

## For developers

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
