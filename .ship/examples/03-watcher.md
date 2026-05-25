40ms.

That's how long my watcher took to debounce.
Long enough to drop keystrokes mid-save.
Long enough to make me notice.

So I rewrote it.

Single fs.watch. No chokidar. No nodemon.
Boots in 12ms. Reloads in 3.

No daemons. No config. No plugins.

Just save.
