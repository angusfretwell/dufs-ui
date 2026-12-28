# dufs-ui

dufs-ui is a web UI for [dufs](https://github.com/sigoden/dufs), built for browsing a read-only share.

- See the newest files anywhere under the current folder on a shelf above the folders and files.
- Tell files apart at a glance: images, videos, HTML pages and Markdown show their contents as thumbnails.
- Preview images, videos and other files, and swipe or arrow through them. Pinch to zoom in on an image.
- Search the current folder as you type, with matches from subfolders below.
- Open folders without a page load. Folders start loading before you click, and going back is instant.

The root folder is named after the first part of the hostname, so `files.example.com` shows `files`. Search and the recent shelf need dufs to run with `--allow-search`.

## Install

Each release attaches the built UI as `dufs-ui.tar.gz`. Install it with [mise](https://mise.jdx.dev) and pass the folder to dufs:

```sh
mise use -g github:angusfretwell/dufs-ui
dufs ~/share --allow-search --assets "$(mise where github:angusfretwell/dufs-ui)"
```

dufs reads `index.html` only at startup, so restart it after upgrading.

## Develop

Node and pnpm are pinned in `mise.toml`.

```sh
mise install
pnpm install
pnpm test                                       # run the tests
pnpm build                                      # typecheck and build into dist/
dufs ~/share --allow-search --assets dist       # serve a share with the build
```

Pushing a `v*` tag builds the UI and attaches `dufs-ui.tar.gz` to a GitHub release.
