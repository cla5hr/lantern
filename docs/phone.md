# Lantern on a phone

There are three ways. All of them work without the internet once Lantern is there, and none of them sends anything anywhere.

| | Android | iPhone and iPad | Computer |
|---|---|---|---|
| **From the web site** | Chrome: Settings in Lantern, or the browser's menu, "Install app" | Safari: Share, then "Add to Home Screen" | Chrome or Edge: Settings in Lantern, or the sign in the address bar |
| **As an app file** (`lantern.apk`) | Android 8 or newer | not possible, Apple allows no such files | |
| **Only in the browser** | open the page | open the page | open the page |

**Not tried yet:** nobody has run the Android app on a real phone so far. Every part of the file was checked against Android's own description of it, and its program was run in a stand-in for Android
(see [below](#how-it-was-checked)). The way from the web site was tried in Chrome on a computer. If something is odd on yours, please open an issue.

## Your files

Each of these ways has a disk of its own, except that the app installed by Chrome shares the disk of Chrome. On an **iPhone the installed app begins with an empty one**, apart from Safari's. To take your files along: Settings, Storage, "Save a copy" in the old one, and "Bring a copy back" in the new one.

Phones that run out of room throw away what web pages keep. Lantern asks the browser not to do that when it runs as an app, but a copy now and then is still a good idea. **Removing an app removes its files.**

## The app file

1. Get `lantern.apk` from the latest release on the phone and open it.
2. Android warns: the file does not come from the Play Store. Allow it once for the browser or the file program you opened it with. Android may also offer to look at the app before; that is fine.
3. Lantern is among your apps now.

* It fills the whole screen. A swipe from the edge shows the phone's bars for a moment.
* **The back button is the Escape key.** Pressed three times quickly it leaves Lantern, which waits as it is.
* Saving a file asks where to put it; bringing one in opens the phone's own window for files. Several at once are fine, whole folders are not.
* **Links:** Android opens links to Lantern's web site in the browser. To have them open in the app: the phone's Settings, Apps, Lantern, "Open by default", add the address. Without that, *share* the message with the link: Lantern is in the list.
  That also works for the code that a friend sends back for Tin Can.
* It has one permission, "internet". Tin Can needs it, from phone to phone. The app loads nothing from there: its page is inside the file, and it answers every request itself.
* If the phone takes the memory away, Lantern starts again, with less if it was in front of you. What was saved is there; what was not is lost.

## Making them

```
node tools/build.js             # the page
node tools/site.js              # build/site/: the web site, with what a browser needs to install it
node tools/apk.js               # build/lantern.apk, signed with a key for tests
```

Neither needs anything but Node.js, no Android tools either. `tools/dex.js` is the assembler for `phone/app.smali`, the 900 lines that are the app; `tools/apk.js` writes everything else in the file.

### The key

Every Android app is signed, and a phone takes a newer one only if it is signed with **the same key**. Without `--key` a key for tests is made in `build/`, which is good for trying the app on your own phone and for nothing else:
to change from it to the real one, the app has to be removed first, with all its files.

For the app that others get, make the real key once, outside of this folder:

```
node tools/apk.js --new-key ../lantern-key.pem
node tools/apk.js --key ../lantern-key.pem
```

Keep that file and a second copy of it somewhere else: a USB stick, a password manager, or a private repository that holds nothing but keys. If it is lost, nobody who has the app can ever get a newer one. If somebody else has it, they can make an app that phones take for yours. It must never be in the
repository; the tool refuses to put it there.

A newer app also needs a higher number: it comes from `version` in `package.json`.

## How the web site does it

`build/lantern.html` stays one file that asks nobody for anything. `tools/site.js` makes `index.html` from it, which names a few more files: `manifest.webmanifest` (name, colours, pictures), the pictures, and `sw.js`, the browser's helper that keeps the page.
That helper knows the check sum of its page. It takes over only when it holds exactly this page, so nobody can end up with half of one, or with an old page that a server in between still had. A new version is fetched while the old one runs, and is there at the next start.

## How the app does it

One window, one web view. The page has the address `https://lantern.localhost/`, a name that belongs to nobody but the device itself; what it saves hangs on it, so it must never change. For saving files the app opens a channel to the page
(`createWebMessageChannel`), which Android hands over only to this address. Over it go short texts:

| The page says | The app does | and answers |
|---|---|---|
| `save:NAME` | asks where to put it | `go`, or `no` |
| `data:BASE64` | writes a piece | `more`, or `no` |
| `end` | closes the file | `done`, or `no` |
| `stop` | closes it, and says that it is not whole | `no` |
| | the back button was pressed | `back` |

The page's side is `host/app.js`. Links to other pages open in the real browser, and only after a tap.

### How it was checked

`node tests/run.js host/apk host/site`. The first takes the file apart again with a reader of its own: the zip, the signature, the manifest, the pictures, the program. It follows every way through the program with the kinds of values in its registers, as Android does before it runs one, and holds each call
against a table of Android (`tests/host/android_api.txt`) that was compared with the reference on developer.android.com. Then it runs the program with a stand-in for Android around it: starting, links, the back button, files in and out with every way they can fail, the keyboard, and a page that dies.
