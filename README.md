# dufs-ui

A custom web UI for [dufs](https://github.com/sigoden/dufs), built for browsing a read-only share.

- A shelf of the newest files anywhere under the current folder, then folders, then files.
- Thumbnails for images and videos, and a full-screen preview you can swipe or arrow through.
- Search that filters the current folder as you type and finds matches in subfolders.
- Folder changes happen in the page, with folders loaded ahead of the click and cached for going back.

The name of the root folder comes from the first part of the hostname, so `files.example.com` shows `files`.

Search and the recent shelf need dufs to run with `--allow-search`. Uploads, deletes and edits aren't supported.

## Install

Each release has a `dufs-ui.tar.gz` of the built assets. Unpack it and pass the folder to dufs:

```sh
mkdir -p ~/.local/share/dufs-ui
curl -fsSL https://github.com/angusfretwell/dufs-ui/releases/latest/download/dufs-ui.tar.gz | tar -xz -C ~/.local/share/dufs-ui
dufs ~/share --allow-search --assets ~/.local/share/dufs-ui
```

Or install it with [mise](https://mise.jdx.dev):

```sh
mise use -g github:angusfretwell/dufs-ui
dufs ~/share --allow-search --assets "$(mise where github:angusfretwell/dufs-ui)"
```

dufs reads `index.html` once, at startup, so restart it after upgrading. The other assets have hashed file names, because dufs tells browsers to cache them for a year.

## Development

```sh
mise install
pnpm install
pnpm build
dufs ~/share --allow-search --assets dist
```

`pnpm build` typechecks and writes the assets to `dist/`. Rebuild and restart dufs to see changes.

To release, push a `v*` tag. CI builds the assets and attaches `dufs-ui.tar.gz` to a GitHub release.

The styling and components come from [pr-deck](https://github.com/angusfretwell/pr-deck), which adapts them from [coss ui](https://coss.com/ui).
