# CLI Tool Logos

Official marks and neutral type monograms for the 13 CLI tools covered in
`website/docs/developer-tools/cli-tools.md`. `ToolMark` renders transparent
single-color silhouettes as monochrome CSS masks (`background:
var(--text-heading)`) and compound artwork as achromatic images.

Tools without an official standalone square mark use a neutral type monogram
derived from the project name. These monograms are labels, not official brand
assets.

| File                | Product       | Source (official)                                                                                     | Adaptation                                                                                                    |
| ------------------- | ------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `ripgrep.svg`       | ripgrep       | No official standalone logo in `BurntSushi/ripgrep`                                                   | Neutral `rg` monogram; mask                                                                                   |
| `fd.svg`            | fd            | No official standalone logo in `sharkdp/fd`                                                           | Neutral `fd` monogram; mask                                                                                   |
| `micro.svg`         | micro         | https://github.com/micro-editor/micro (`assets/micro-logo-mark.svg`, `master` branch)                 | Geometry verbatim; direct image preserves the two fills                                                       |
| `fresh.webp`        | Fresh         | https://getfresh.dev/public/assets/logo.webp                                                          | Verbatim; direct image; dark theme lifts mid-tones                                                            |
| `bat.svg`           | bat           | Official header at `sharkdp/bat` (`doc/logo-header.svg`) is a wide wordmark                           | Neutral `bat` monogram; mask                                                                                  |
| `lazygit.svg`       | lazygit       | Official README banner at `jesseduffield/lazygit` is wide artwork with an opaque background           | Neutral `lg` monogram; mask                                                                                   |
| `eza.png`           | eza           | https://eza.rocks/icon-192.png                                                                        | Verbatim; direct image with theme-colored frame                                                               |
| `yazi.png`          | yazi          | https://github.com/sxyazi/yazi (`assets/logo.png`, `main` branch)                                     | Downscaled to 256px; direct image                                                                             |
| `fzf.svg`           | fzf           | Official `fzf-color.png` header is a wide wordmark                                                    | Neutral `fzf` monogram; mask                                                                                  |
| `zoxide.svg`        | zoxide        | https://github.com/ajeetdsouza/zoxide (`contrib/logo-light.svg`, `main` branch)                       | Verbatim; dark app icon for light theme                                                                       |
| `zoxide-dark.svg`   | zoxide        | https://github.com/ajeetdsouza/zoxide (`contrib/logo-dark.svg`, `main` branch)                        | Verbatim; light app icon for dark theme                                                                       |
| `tmux.svg`          | tmux          | https://github.com/tmux/tmux (`logo/tmux-logomark.svg`, `master` branch)                              | Flattened to `currentColor`; preserves the pane cutout; mask                                                  |
| `zellij.svg`        | Zellij        | https://github.com/zellij-org/zellij (`assets/logo.svg`, `main` branch)                               | Geometry verbatim; direct image                                                                               |
| `agent-browser.svg` | agent-browser | https://agent-browser.dev/favicon.ico (256px frame: filled circle with an upward triangular knockout) | Reconstructed as a single even-odd path so CSS masking yields the knockout; proportions traced from the frame |

Logos are trademarks of their respective owners; fetched 2026-12-16.
