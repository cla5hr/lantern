# Lantern on a phone

There are three ways. All of them work without the internet once Lantern is there, and none of them asks the internet for anything by itself. Only you can start that: with an address that you type into Moth or a link you follow there, or with Tin Can.

| | Android | iPhone and iPad | Computer |
|---|---|---|---|
| **From the web site** | Chrome: Settings in Lantern, or the browser's menu, "Install app" | Safari: Share, then "Add to Home Screen" | Chrome or Edge: Settings in Lantern, or the sign in the address bar |
| **As an app file** (`lantern.apk`) | Android 8 or newer | not possible, Apple allows no such files | |
| **Only in the browser** | open the page | open the page | open the page |
| **Real web sites in Moth** | in the app file only | not possible | with the helper, see the [guide](GUIDE.md#real-web-sites) |

**Not tried yet:** nobody has run the Android app on a real phone so far. Every part of the file was checked against Android's own description of it, and its program was run in a stand-in for Android
(see [below](#how-it-was-checked)). The way from the web site was tried in Chrome on a computer. [What to try first](#trying-it-on-a-real-phone) is a list for whoever has a phone at hand. If something is odd on yours, please open an issue.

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
* **What it may do:** "Internet" is for real web sites in Moth and for Tin Can. "Microphone" is for talking in Tin Can; Android asks you the first time you start to talk, and "no" is a fine answer, everything else still works. There is no camera, no
  place, no contacts and no files of yours, except those you hand over.
* If the phone takes the memory away, Lantern starts again, with less if it was in front of you. What was saved is there; what was not is lost.

## Real web sites

In the app, Moth reaches the real internet: type an address. In a browser it can't, because browsers let no page open lines to other computers, and on an iPhone or iPad nothing but web pages can be installed.

**Nothing is asked from the internet before you go to an address.** From then on Moth does what every browser does: it asks the site you named, and for the pictures, styles and scripts that its page names, also at other sites. Names are looked up by your phone, as for every other app.
There is no server of ours in between, and the app writes nothing down. Your provider and the sites see what they see of every other browser.

The rules are those of the helper for computers, one for one:

* Only public addresses. The phone itself, your home network, the inner networks of mobile operators and everything in the network your phone is in are refused, also in the new spelling (IPv6) and when a name of the internet points there. The app connects to the very address it has checked.
* Only the two usual ports, 80 and 443.
* With `https` the phone checks the certificate as for its own apps, and the name in it. If something is wrong there is no "go on anyway".
* 24 lines at once, 900 a minute, 128 MB in and 32 MB out for each; one that is silent for a minute ends. A page that is slow to read makes the site wait, not the phone's memory grow.

Mobile data costs what it costs everywhere; Moth saves nothing there. When the phone changes from Wi-Fi to mobile, open lines break: Moth shows what has arrived, or a message, and "Reload" asks again. Sites that insist on the newest of all browsers may look odd or refuse, as on a computer.

Two things don't work: networks that let nothing out but through a proxy (some companies and schools), and certificates that you or your company added to the phone by hand. Both are ignored on purpose, for the sake of the rules above.

## Making them

```
node tools/build.js             # the page
node tools/site.js              # build/site/: the web site, with what a browser needs to install it
node tools/apk.js               # build/lantern.apk, signed with a key for tests
```

Neither needs anything but Node.js, no Android tools either. `tools/dex.js` is the assembler for `phone/app.smali`, the 2,600 lines that are the app; `tools/apk.js` writes everything else in the file.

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
| `#` and a line's text | see below | `#` and a line's text |

The page's side is `host/app.js`. Links to other pages open in the real browser, and only after a tap.

### Lines to the internet

The page stays shut in: its rules let it ask nobody, and the app still answers each of its requests itself, with the page or with "not found". What Moth needs goes over the channel, which no other page can get. Each text is `#`, two letters that name the line, one for what it is about, and the rest:

| The page says | meaning | | The app says | meaning |
|---|---|---|---|---|
| `os443 NAME`, `op80 NAME` | open a line, secured or plain | | `k` | it is open |
| `dBYTES` | send these | | `nWORDS` | it is not, and why |
| `+NUMBER` | so many bytes are used up | | `dBYTES` | these have come |
| `c` | close | | `+NUMBER` | so many bytes are written |
| `?LETTERS` | say this back | | `e` | the line has ended |

Android's channel carries only text, in every version. Bytes travel as one letter each (U+0000 to U+00FF): on the page's side that costs about 5 ms for each megabyte that goes and 10 ms for each that comes, and the channel moves exactly as many letters as there are
bytes. Base64 needs a third more letters and was no faster; two bytes in a letter are quicker but make letters that don't exist, which not every web view leaves alone. Before the first line the page sends all 256 letters and gets them back; if one is different, there is no internet instead of a wrong one.

A line has a thread that looks up, connects and reads, and one that writes. The window's thread, the only one that may touch the web view, never waits for them. At most 1 MB lies between app and page, and 2 MB on the way out. When the page goes, for whatever reason, all lines end.
Addresses are judged by the class `Addresses` in `phone/app.smali`, whose table `tools/apk.js` takes from `relay/addresses.js`, so that there is only one.

### The microphone

The web view asks the app when a page wants to listen. The app says no unless it is our own page and wants sound and nothing else; then Android asks you, if it hasn't yet. The camera is always refused, and the app has no permission for it.

### How it was checked

`node tests/run.js host/apk host/site host/phone`. The first takes the file apart again with a reader of its own: the zip, the signature, the manifest, the pictures, the program. It follows every way through the program with the kinds of values in its registers, as Android does before it runs one, and holds each call
against a table of Android (`tests/host/android_api.txt`) that was compared with the reference on developer.android.com. Then it runs the program with a stand-in for Android around it: starting, links, the back button, files in and out with every way they can fail, the keyboard, the microphone, the back gesture, and a page that dies.

The lines to the internet are tried in the same stand-in, which has threads that take turns at random, a network and secure sockets with their habits: they block, they throw. Small servers on 127.0.0.1 play the internet. The app is told nothing about that; it
believes it speaks with public addresses. The checks: each rule for addresses against the same list as the helper's, every failure with its message, too much and too fast in both directions, silence, sleep, bad certificates, a page that talks nonsense, a line closed before each single step it can take, and Moth itself,
from the address you type to the picture.

### Trying it on a real phone

For whoever does it first. Please write down the phone, its Android version (Settings, About phone) and the number of the point where something was different. Nothing here can harm the phone; removing the app removes all of it.

1. **Install** `lantern.apk` as [above](#the-app-file) and open it. The screen should be dark from the first moment, never white, and then show Lantern.
2. **Edges:** the bar at the bottom with the clock should be whole, not under the camera, a round corner or the phone's own bar. Turn the phone: the same, sideways, and nothing starts again.
3. **Keyboard:** open the Editor and tap into it. The phone's keyboard comes, and the line you write in stays above it. Type a few words, also with the suggestions above the keyboard.
4. **Back:** swipe from the edge as you go back elsewhere (or press the button). An open menu closes, as with Escape. Three times quickly leaves Lantern; open it again, and it is as it was.
5. **A file out and in:** Settings, Storage, "Save a copy". The phone asks where to. Then "Bring a copy back".
6. **Moth:** its first page should say "Real web sites work here, too". Type `example.com`. A short page about examples appears. Try `https://example.com`, then a few sites you know.
7. **Refused:** type `127.0.0.1` and then the address of your router (often `192.168.1.1` or `192.168.0.1`). Moth should say that these are not public addresses. If the router's page appears, that is a serious mistake: please report it.
8. **Certificates:** `https://expired.badssl.com`, `https://wrong.host.badssl.com` and `https://self-signed.badssl.com` are made for such tests. Moth should refuse all three and say why.
9. **Without internet:** switch to flight mode and reload. Moth should say that the phone is not connected. Switch it off again and reload.
10. **Wi-Fi to mobile:** open a large page, and switch Wi-Fi off while it loads. It may break off with a message; reloading should work at once.
11. **Sleep:** open a site, switch the screen off for ten minutes, come back and follow a link. It should load, not wait for ever.
12. **Something else for a while:** open three or four large apps, then Lantern again. It is as you left it, or it has started anew. It must not be a white or empty window.
13. **Microphone:** Tin Can, "Talk", with somebody else. Android asks; try "Don't allow" first: Lantern should say so in words, and go on. Then allow it (Settings, Apps, Lantern, Permissions).
14. **Tin Can with two phones,** once in the same Wi-Fi and once with one of them on mobile data.
15. **Uninstall** and look at the time and the battery it took, if you like: Settings, Battery. In the background Lantern should need next to nothing.

What we are least sure of, because only a real phone can tell: point 2 on phones with round corners or a camera in the picture, the exact words after a failed connection in 8 and 9 (they are chosen by the kind of error, and makers change those), whether Android 15 and newer cut the lines when Lantern is in the background (then
Moth shows a message and reloading helps), and whether the microphone goes on while another app is in front (from Android 9 on the system stops it, as far as we know; on Android 8 it may go on until you hang up).
