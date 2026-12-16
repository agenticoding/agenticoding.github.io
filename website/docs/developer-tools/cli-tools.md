---
title: Modern CLI Tools for Multi-Agent Workflows
sidebar_label: Modern CLI Tools
---

import ToolMark from '@site/src/components/VisualElements/ToolMark';

[Modern terminals](/developer-tools/terminals) combined with CLI tools achieve feature parity with traditional IDEs—ripgrep + fzf for global search, yazi for file exploration, tmux/Zellij for pane management, lazygit for git operations. For multi-agent development, this stack becomes critical infrastructure: session persistence across disconnects, rapid context switching between worktrees, and efficient file operations without breaking flow.

**Seven categories:** Search & discovery (ripgrep, fd), text editing & inspection (micro, Fresh, bat), file navigation (eza, yazi, fzf, zoxide), terminal multiplexers (tmux, Zellij), connectivity & remote access (Tailscale, NetBird, ZeroTier, Cloudflare Tunnel + Access), git operations (lazygit), and browser automation (agent-browser) address the most frequent CLI tasks in multi-agent development workflows.

## Search & Discovery Tools

### <ToolMark src="/img/cli-tool-logos/ripgrep.svg" /> ripgrep {#ripgrep}

[**ripgrep**](https://github.com/BurntSushi/ripgrep) is a Rust-based line-oriented search tool that combines the speed of specialized tools with the flexibility of grep. Single binary, no dependencies, cross-platform support.

**Key differentiators:** 10-20x faster than grep by default, critical when agents perform dozens of searches per single task. Respects `.gitignore`, `.ignore`, and `.hgignore` files by default, automatically filtering node_modules, build artifacts, and versioned dependencies—reducing irrelevant matches and parse errors. Recursive directory search is default (`rg pattern` searches from current directory downward) instead of requiring explicit `-r` flags. Regex support using Rust regex engine with lookahead/lookbehind, Unicode awareness, and PCRE feature parity. Supports multiline search with `--multiline-dotall` flag. Integration-ready with fzf, ripgrep-all (`rga`) for searching PDFs/archives/compressed files, and multiple output formats (JSON, CSV, plain text).

**Best suited for:** Developers conducting rapid multi-agent research across codebases, where search performance compounds across dozens of parallel queries. Engineers managing large repositories (100k+ files) where grep becomes noticeably slow. Teams using ripgrep across development scripts, Makefiles, and CI/CD pipelines where `.gitignore` awareness reduces false positives.

**Trade-offs:** Rust regex engine differences mean some advanced Perl regex patterns may not work (though coverage is extensive). Default `.gitignore` respect can surprise users expecting grep's universal search—requires `--no-ignore` flag to override, adding cognitive burden for edge cases. Limited by line-oriented output; searching within binary files or deeply nested structures requires additional flags or companion tools.

**Installation:**

```bash narration="Every common route is covered: Homebrew on macOS, Cargo for a Rust toolchain, and the native package managers on Debian, Ubuntu and Arch. The result is one dependency-free binary on your path, and its ignore-aware search works immediately."
# macOS
brew install ripgrep

# Cargo (Rust)
cargo install ripgrep

# Linux package managers
sudo apt install ripgrep     # Debian/Ubuntu
sudo pacman -S ripgrep       # Arch
```

### <ToolMark src="/img/cli-tool-logos/fd.svg" /> fd {#fd}

[**fd**](https://github.com/sharkdp/fd) is a Rust-based find replacement optimized for simplicity and performance. Single binary, zero dependencies, cross-platform support.

**Key differentiators:** Colored output for directories, symlinks, and executables by default without flag overhead. Implicit `.gitignore` and `.ignore` file support skips hidden directories and ignored patterns automatically (use `--no-ignore` to override). Parallel execution across CPU cores for large directory traversals (default 4 workers, configurable via `--threads`). Regex-first pattern syntax beats find's complicated `-name` and `-type` expressions. Clean piping to xargs/parallel/ripgrep without needing `-print0` workarounds. Sensible defaults (case-insensitive on macOS, hidden files excluded, color support) require no configuration.

**Best suited for:** Engineers building multi-agent scripts that traverse large worktrees without manual ignore management. Developers discovering file patterns for ripgrep integration—fd output naturally feeds ripgrep for code search workflows. Users working across git worktrees who need instant file location without complex find syntax.

**Trade-offs:** Different syntax than POSIX find means scripts require translation when porting between systems. Some advanced find options (complex action chains, `-exec` with multiple conditions) not directly supported—occasional fallback to find still necessary. Colored output adds noise in pipes unless explicitly disabled (though fd auto-detects when piped and disables colors).

**Installation:**

```bash narration="fd installs through Homebrew, Cargo, or your distribution's package manager, where it is usually named fd-find because GNU find already owns the short name. Either path yields a single binary whose parallel, ignore-aware search behaves the same."
# macOS
brew install fd

# Cargo (Rust)
cargo install fd-find

# Linux package managers
sudo apt install fd-find       # Debian/Ubuntu
sudo pacman -S fd              # Arch
```

## Text Editing & Inspection

### <ToolMark src="/img/cli-tool-logos/micro.svg" mode="image" /> micro {#micro}

[**micro**](https://micro-editor.github.io/) is a Go-based terminal text editor that brings GUI-like keybindings to the command line. Single binary, no dependencies, cross-platform support.

**Key differentiators:** Ctrl+S to save, Ctrl+Q to quit, Ctrl+F to find—no modal editing or memorization required. Syntax highlighting for 130+ languages out of box. Multi-cursor support (Sublime-style) for parallel editing. Lua plugin system for extensibility. Integrated terminal and mouse support for hybrid keyboard/mouse workflows.

**Best suited for:** Developers needing quick edits in agent context without switching to IDE. Engineers who find Vim's modal editing overhead for one-line changes. Users wanting terminal editing with familiar modern editor keybindings (coming from VSCode, Sublime, or similar GUI editors).

**Trade-offs:** Feature-minimal compared to IDEs—no LSP integration, limited refactoring tools, basic navigation. Not as powerful as Vim/Neovim for complex multi-file operations or advanced text object manipulation. For large files (1000+ lines) or deep code exploration, IDE remains superior tool choice.

**Installation:**

```bash narration="micro installs from Homebrew, a direct download script, or the Go toolchain. All three place a single self-contained binary on your path with no runtime dependency; clipboard support on Linux optionally needs a helper such as xclip or xsel."
# macOS
brew install micro

# Linux (binary)
curl https://getmic.ro | bash

# Cross-platform (Go)
go install github.com/zyedidia/micro/cmd/micro@latest
```

Requirements: None (static binary). Optional: clipboard support via xclip/xsel on Linux.

### <ToolMark src="/img/cli-tool-logos/fresh.webp" mode="image" darkImageTone="lift" /> Fresh {#fresh}

[**Fresh**](https://sinelaw.github.io/fresh/) is a Rust-based terminal editor designed for discovery and speed. Brings GUI-like usability (standard keybindings, mouse support, command palette) to the terminal with LSP integration.

**Key differentiators:** Non-modal editing with familiar keybindings (Ctrl+S, Ctrl+Z, Ctrl+F)—no Vim learning curve required. Full mouse support with menu bar and command palette for feature discovery. LSP integration provides go-to-definition, inline diagnostics, hover documentation, and code actions. Handles 10GB+ files instantly via lazy-loading piece tree (~36MB memory for 2GB file vs ~2GB for Neovim). TypeScript/Deno plugin system runs in a sandboxed environment for secure, modern extensibility. Built-in file explorer and integrated terminal.

**Best suited for:** Developers wanting IDE-like terminal editing without modal editing overhead. Engineers working with large log files or data files where other editors struggle or crash. Users wanting micro's approachability combined with LSP-powered code intelligence. Teams needing extensibility via familiar TypeScript ecosystem rather than Lua or Vimscript.

**Trade-offs:** Newer project still maturing—smaller community and plugin ecosystem than established editors. Requires Deno runtime for plugin development. Less battle-tested than micro for simple editing tasks. Some advanced Vim/Neovim workflows (complex macros, extensive plugin chains) not yet replicated.

**Installation:**

```bash narration="Fresh is distributed through a Homebrew tap, Cargo, npm for cross-platform installs, and the Arch user repository. The channel only affects naming and updates; plugin development additionally needs the Deno runtime, which the static binary itself does not."
# macOS
brew tap sinelaw/fresh && brew install fresh-editor

# Cargo (Rust)
cargo install fresh-editor

# npm (cross-platform)
npm install -g @fresh-editor/fresh-editor

# Linux package managers
yay -S fresh-editor          # Arch (AUR)
```

Requirements: None (static binary). Optional: Deno for plugin development.

### <ToolMark src="/img/cli-tool-logos/bat.svg" /> bat {#bat}

[**bat**](https://github.com/sharkdp/bat) is a Rust-based cat replacement with built-in syntax highlighting and git integration. Single binary, cross-platform, actively maintained.

**Key differentiators:** Syntax highlighting for 100+ languages prevents context loss when agents reference code snippets. Git integration shows line modifications (`--diff` mode compares against git index). Line numbers and column wrapping without needing less pager. Integration with external syntax definitions via DRY (Don't Repeat Yourself) configuration. Configurable through `BAT_CONFIG_PATH` environment variable for theme and style customization. Respects system colors and theme preferences across terminal emulators.

**Best suited for:** Developers inspecting files during agent workflows without breaking context (quick lookups stay in terminal vs IDE context switch). Engineers reviewing git modifications to understand what changed before agent processing. Users pairing bat with yazi previewer or fzf preview window for syntax-highlighted file navigation.

**Trade-offs:** Slightly slower than plain cat due to syntax highlighting overhead (negligible for typical use). Requires Nerd Font or compatible font for icon support in some terminal setups. Syntax highlighter is opinionated—custom language definitions require configuration rather than built-in extensibility.

**Installation:**

```bash narration="bat installs from Homebrew, Cargo, or the Debian, Ubuntu and Arch repositories. The result is one binary that replaces cat with syntax highlighting and git-aware diffs, while icon-heavy themes also need a compatible Nerd Font."
# macOS
brew install bat

# Cargo (Rust)
cargo install bat

# Linux package managers
sudo apt install bat        # Debian/Ubuntu
sudo pacman -S bat         # Arch
```

## Git Operations

### <ToolMark src="/img/cli-tool-logos/lazygit.svg" /> lazygit {#lazygit}

[**lazygit**](https://github.com/jesseduffield/lazygit) is a Go-based Git TUI (terminal user interface) for visual branch management, interactive staging, and commit navigation. Cross-platform with extensive customization options.

**Key differentiators:** Visual branch tree shows repository topology without command memorization. Interactive staging supports hunk selection and individual line staging. Commit navigation browses history with inline diffs. Customizable keybindings via YAML config. Mouse support for clicking to select, scrolling through commits. Multi-worktree awareness for parallel branch development.

**Best suited for:** Developers managing multi-worktree workflows who need visual branch context. Engineers doing complex interactive rebases, cherry-picks, and merges. Users wanting git discoverability via menu-driven interface instead of command memorization.

**Trade-offs:** Performance degrades on massive repositories (Linux kernel: 57s load time, 2.6GB RAM usage). Not a replacement for all git commands—some operations faster via raw CLI. Learning curve for keybindings, though discoverable via built-in help menu.

**Installation:**

```bash narration="lazygit arrives via Homebrew, the Go toolchain, Scoop on Windows, or the usual Linux package managers. It is a terminal interface layered over the git binary, so git must already be installed and customization lives in a YAML file under your user config."
# macOS
brew install lazygit

# Go
go install github.com/jesseduffield/lazygit@latest

# Windows
scoop install lazygit

# Linux package managers
sudo apt install lazygit     # Debian/Ubuntu
sudo pacman -S lazygit       # Arch
```

Requirements: git. Optional: custom config in `~/.config/lazygit/config.yml`.

## File Navigation

### <ToolMark src="/img/cli-tool-logos/eza.png" mode="image" imageFrame /> eza {#eza}

[**eza**](https://eza.rocks/) is a Rust-based ls replacement, actively maintained fork of the unmaintained exa project. Fast, feature-rich, with better defaults than traditional ls.

**Key differentiators:** Colors for file types and permissions by default. Git integration shows per-file status (`--git`) or per-directory repository state (`--git-repos`). Human-readable file sizes in long format without flags. Tree view (`--tree`), icons support (`--icons`), and hyperlink support for terminal emulators. Fixes Grid Bug from exa that caused rendering issues.

**Best suited for:** Developers working across git worktrees who need instant branch status visibility. Engineers wanting better ls defaults without heavy configuration overhead. Users comfortable with modern Rust tooling ecosystem and willing to install additional dependencies.

**Trade-offs:** More dependencies than ls (Rust binary, optional Nerd Fonts for icons). Some features need configuration (icon support requires compatible fonts). Slightly longer learning curve for advanced options, though defaults work well immediately.

**Installation:**

```bash narration="eza installs through Homebrew, Cargo, or the Debian, Ubuntu and Arch repositories. It is the maintained fork of the abandoned exa project, so switching gains you git status columns, a tree view and icons while keeping an ls-compatible command."
# macOS
brew install eza

# Cargo (Rust)
cargo install eza

# Linux package managers
sudo apt install eza      # Debian/Ubuntu
sudo pacman -S eza        # Arch
```

### <ToolMark src="/img/cli-tool-logos/yazi.png" mode="image" /> yazi {#yazi}

[**yazi**](https://yazi-rs.github.io/) is a Rust-based terminal file manager with full asynchronous I/O and multi-threaded CPU task distribution. Currently in public beta, suitable as daily driver.

**Key differentiators:** Full asynchronous architecture keeps UI responsive during heavy operations (large directories, remote filesystems). Rich preview support for images (Kitty, Sixel, iTerm2, WezTerm protocols), videos, PDFs, archives, and code with syntax highlighting via built-in integration. Lua-based plugin system with package manager for extensibility. Vim-like keybindings with visual mode, multi-tab support, and auto-completion. Client-server architecture with pub-sub model enables cross-instance communication. Integrates with ripgrep, fd, fzf, and zoxide for enhanced workflows.

**Best suited for:** Developers navigating complex directory structures who need rich file previews without leaving terminal. Engineers working with remote filesystems where responsiveness matters (async I/O prevents UI freezing). Users wanting Vim-like file management with extensive customization (Lua plugins, themes, custom previewers).

**Trade-offs:** Currently in public beta—stable enough for daily use but evolving rapidly. More complex than simpler tools like nnn (which is tiny, nearly 0-config). Learning curve for Vim keybindings if coming from traditional file managers. Lacks "undo" feature that Vifm provides.

**Installation:**

```bash narration="yazi installs from Homebrew, Cargo, or Arch's repository. Cargo pulls both the file manager and its companion command-line helper, which is why two crates are named together; the asynchronous interface then previews images, video and archives without leaving the terminal."
# macOS
brew install yazi

# Cargo (Rust)
cargo install --locked yazi-fm yazi-cli

# Linux package managers
sudo pacman -S yazi       # Arch
```

### <ToolMark src="/img/cli-tool-logos/fzf.svg" /> fzf {#fzf}

[**fzf**](https://junegunn.github.io/fzf/) is a Go-based fuzzy finder that processes millions of items instantly. Single binary, 11+ years mature (since 2013), widely adopted as the standard fuzzy CLI tool.

**Key differentiators:** Shell integration provides Ctrl+R (history search), Ctrl+T (file search), Alt+C (directory navigation), and `**<TAB>` (fuzzy completion for any command). Vim/Neovim integration via fzf.vim and fzf-lua plugins. Tmux integration via fzf-tmux wrapper for popup windows. Preview window support shows file contents or git diffs during selection. Highly customizable via environment variables (FZF_DEFAULT_OPTS, FZF_DEFAULT_COMMAND). Pipe-friendly architecture works with any command output.

**Best suited for:** Developers navigating large codebases who need instant file/symbol location without IDE context switches. Engineers with heavy shell usage for command history search and script selection. Users wanting fuzzy selection everywhere—git branches, docker containers, kubernetes pods, process lists.

**Installation:**

```bash narration="fzf installs from Homebrew, a shallow git clone, or your package manager. On Homebrew the second command matters: it runs fzf's own installer, which wires the key bindings into your shell configuration, so skipping it gives you the binary without the shortcuts."
# macOS
brew install fzf
$(brew --prefix)/opt/fzf/install  # Shell integration

# Git clone
git clone --depth 1 https://github.com/junegunn/fzf.git ~/.fzf
~/.fzf/install

# Linux package managers
sudo apt install fzf      # Debian/Ubuntu
sudo pacman -S fzf        # Arch
```

:::tip fzf Shell Integration
Full fzf power requires shell integration. After installation, run:

```bash narration="These lines are fzf's shell integration script in its Homebrew and manual-git variants. Running the one matching your installation adds the keyboard shortcuts for history search, file search, directory jumping and fuzzy completion, which is what turns the binary into a daily driver."
$(brew --prefix)/opt/fzf/install  # macOS Homebrew
~/.fzf/install                     # Git installation
```

Enables: Ctrl+R (history), Ctrl+T (files), Alt+C (cd), `**<TAB>` (completion)
:::

### <ToolMark src="/img/cli-tool-logos/zoxide.svg" darkSrc="/img/cli-tool-logos/zoxide-dark.svg" mode="image" /> zoxide {#zoxide}

[**zoxide**](https://github.com/ajeetdsouza/zoxide) is a Rust-based cd replacement that learns directory navigation patterns. Single binary, zero dependencies, cross-platform support.

**Key differentiators:** Frecency algorithm (frequency + recency weighted) automatically learns which directories you visit most. Jump to any directory with partial name matching (`z proj` navigates to `/path/to/project`). Sub-directory shortcuts with `zi` for interactive selection. Seamless `cd` replacement—drop-in alias with no workflow changes. Integration with file managers (yazi, lf) and fzf for enhanced discovery. Fast path learning reduces directory traversal time by 60-80% after initial usage patterns established.

**Best suited for:** Engineers managing multiple worktrees or project directories who spend time context-switching between locations. Developers with deep project structures where multiple `cd` commands happen repeatedly daily. Teams using mono-repos or microservice architectures where jumping between service directories is frequent.

**Trade-offs:** Learning phase required—frecency algorithm takes days to stabilize as zoxide builds path statistics. Partial name matching can occasionally resolve to unexpected directories if multiple paths match (interactive mode `zi` mitigates). Requires shell configuration to replace `cd` completely (adding alias is trivial, but not automatic).

Requires learning new command names (though `z` becomes muscle memory quickly).

**Installation:**

```bash narration="zoxide installs from Homebrew, Cargo, or the Debian, Ubuntu and Arch package managers. Installation alone is not enough: your shell configuration file must also run its init command, after which it takes over directory changing and starts learning the paths you visit most."
# macOS
brew install zoxide

# Cargo (Rust)
cargo install zoxide

# Linux package managers
sudo apt install zoxide       # Debian/Ubuntu
sudo pacman -S zoxide        # Arch
```

Requirements: Add to shell config (`~/.bashrc`, `~/.zshrc`, `~/.config/fish/config.fish`): `eval "$(zoxide init bash)"` or equivalent for your shell. Optional: fzf for `zi` interactive selection.

## Terminal Multiplexers {#session-management}

Terminal multiplexers organize sessions, windows, and panes for parallel agent work. Run one on a remote host to reattach after a disconnect. [Terminals](/developer-tools/terminals) vary: [Rex](/developer-tools/terminals#rex) and [WezTerm](/developer-tools/terminals#wezterm) include multiplexers, others integrate with external multiplexers, and some treat them as ordinary terminal applications. Compare their remote session features with tmux and Zellij below.

### <ToolMark src="/img/cli-tool-logos/tmux.svg" /> tmux {#tmux}

[**tmux**](https://github.com/tmux/tmux) is a C-based terminal multiplexer that enables session persistence, window splitting, and parallel pane execution on local and remote servers. Battle-tested for production use since 2007, recommended for remote servers and critical workflows where terminal disconnects are unacceptable.

**Key differentiators:** Detachable sessions survive SSH disconnects—disconnect from anywhere, reattach from anywhere, with full state preserved. Server-client architecture keeps sessions running server-side even after client exit. Pane splitting (horizontal/vertical) runs multiple agents side-by-side in a single window without context switching. Window management organizes workflows into tabs, each with independent pane layouts. Scriptable configuration via ~/.tmux.conf enables persistent keybindings and plugin management. tmux-resurrect plugin persists sessions across system reboots—restart machine, run `tmux-resurrect restore`, and worktrees + editor state recover fully. Vim-like keybindings (with customization) integrate naturally into vim/nvim workflows.

**Best suited for:** Developers running 4-6 Claude Code instances simultaneously—use multiple windows (one per git worktree) or split panes (agents side-by-side) depending on workflow. Engineers working on remote servers where SSH disconnects are frequent and session loss unacceptable. DevOps/SRE teams monitoring long-running processes that must survive network interruptions. Users combining terminal editors (vim, micro) with tmux for fully keyboard-driven development without IDE.

**Trade-offs:** Steep initial learning curve—pane navigation, window management, and session conceptual model require 1-2 weeks to internalize. Configuration complexity can spiral (plugins, keybindings, theme management) if not disciplined about minimalism. Debugging pane/session state requires understanding server architecture; "stuck" state sometimes requires killing server and losing sessions.

**vs terminal emulator tabs:** Ordinary client-side tabs do not preserve remote processes after a disconnect. A tmux session running on the remote host survives a client disconnect, but not a host reboot without separate restoration. Some [terminals](/developer-tools/terminals) also provide server-side multiplexing.

**vs Zellij:** Newer, friendlier learning curve, better default keybindings and UI polish. tmux trades some UX polish for 15+ years of battle-testing, smaller footprint, and ubiquity on remote servers where you can't install Zellij.

**Installation:**

```bash narration="This installs tmux from Homebrew, the distribution package managers, or by compiling from source, which needs libevent and ncurses. Source builds suit servers whose packaged version is too old; the optional resurrection plugin and plugin manager are added separately."
# macOS
brew install tmux

# Linux
sudo apt install tmux       # Debian/Ubuntu
sudo pacman -S tmux        # Arch
sudo yum install tmux      # RedHat/CentOS

# Build from source
git clone https://github.com/tmux/tmux.git
cd tmux
sh autogen.sh && ./configure && make
sudo make install
```

Requirements: libevent and ncurses (pre-installed on most systems). Optional: tmux-resurrect plugin for session persistence (`git clone https://github.com/tmux-plugins/tmux-resurrect ~/.tmux/plugins/tmux-resurrect`). Optional: tpm (Tmux Plugin Manager) for managing plugins via config.

### <ToolMark src="/img/cli-tool-logos/zellij.svg" mode="image" /> Zellij {#zellij}

[**Zellij**](https://zellij.dev/) is a Rust-based terminal multiplexer with modern UI, batteries-included defaults, and WASM plugin system. Active development, suitable for daily use but evolving rapidly. Consider tmux for remote servers or mission-critical workflows.

**Key differentiators:** Layout system with built-in preset arrangements (tiled, floating, stacked)—immediate productivity without configuration. Auto-tabbing enables splitting panes without explicit window management. WASM-based plugin system allows plugins in any language (Rust, JavaScript, Python via binding). UI provides visual mode/key menu—discover features without memorization. Better default keybindings (intuitive ctrl+arrow navigation) compared to tmux prefix system. Scrollback buffer with search built into the UI. Mouse support for selecting panes, resizing, and scrolling.

**Best suited for:** Developers using Zellij primarily for local development on single machines. Engineers wanting modern defaults without extensive configuration (tmux-style) to achieve basic functionality. Multi-agent workflows requiring frequent context switching between parallel tasks within a single system. Users comfortable with evolving tools and willing to adapt to keybinding changes as the project matures.

**Trade-offs:** Keybindings still evolving—updates may break established muscle memory. Remote server support experimental; ssh session persistence not as battle-tested as tmux. Plugin ecosystem significantly smaller than tmux—fewer power-user extensions available. Not recommended for production remote work or long-running SSH sessions where tmux's stability is essential. Configuration requires YAML/KDL learning instead of tmux's scripting approach.

**vs tmux:** Better defaults and learning curve for local development workflows. Zellij prioritizes accessibility; tmux rewards deep configuration investment. Trade: Zellij less stable for remote work, smaller plugin ecosystem, keybindings still evolving.

**vs terminal emulator splits:** Ordinary client-side splits do not preserve remote sessions after SSH disconnects. A multiplexer running on the remote host can; some terminals, such as [WezTerm](/developer-tools/terminals#wezterm), include their own multiplexer.

**Installation:**

```bash narration="Zellij installs through Homebrew, Cargo, or Arch's package manager, and the comment points to the project's own documentation for the remaining platforms. The list is deliberately partial; layouts and the Wasm plugin system add no extra runtime beyond the binary."
# macOS
brew install zellij

# Cargo (Rust)
cargo install zellij

# Linux package managers
sudo pacman -S zellij       # Arch
# Others: check https://zellij.dev/documentation/installation
```

## Connectivity & Remote Access

Use a [terminal](/developer-tools/terminals) to reach a remote development machine over SSH, then start or reattach a [terminal multiplexer](#session-management) on that machine. The network tool provides connectivity; the multiplexer keeps processes running when SSH disconnects. [Rex](/developer-tools/terminals#rex) combines a terminal and multiplexer with remote access, including built-in Tailscale. Neither connectivity nor multiplexing alone protects sessions from a host reboot or process failure.

Use identity-based access policies, MFA, SSH keys, and least-privilege rules. Keep hosts patched, revoke access when it is no longer needed, and avoid exposing SSH directly to the public internet. An encrypted network does not replace SSH authentication or host security. For direct control without managed coordination, consider [WireGuard](https://www.wireguard.com), with the added work of managing peers and routes.

### <ToolMark src="/img/cli-tool-logos/tailscale.svg" /> Tailscale {#tailscale}

[**Tailscale**](https://tailscale.com/) connects devices in a private WireGuard-based network, with identity-based access policies and optional managed SSH access.

**Best suited for:** Small teams that want straightforward access to remote development hosts without managing a VPN server.

**Trade-offs:** Depends on a coordination service; direct connections can fall back to relays. Review plan limits and access policy defaults for your organization.

**Get started:** [Install Tailscale](https://tailscale.com/download) on both devices, sign in, and permit access to the host. Connect with `ssh user@host` using its Tailscale address or configured name, then run `tmux new -A -s work`. Tailscale SSH is optional; ordinary SSH requires an SSH server and its own authentication.

### <ToolMark src="/img/cli-tool-logos/netbird.svg" /> NetBird {#netbird}

[**NetBird**](https://netbird.io/) connects devices through a WireGuard-based private network with identity integration and access policies. It offers managed and self-hosted deployment options.

**Best suited for:** Teams that want centralized network policy and the option to operate their own control plane.

**Trade-offs:** Self-hosting adds operational and security responsibility; connectivity may use relays when peers cannot connect directly.

**Get started:** [Install NetBird](https://docs.netbird.io/get-started/install) on both devices, enroll them in the same network, and allow the SSH connection in policy. Connect with `ssh user@host` using the host's NetBird address, then attach to your remote multiplexer session.

### <ToolMark src="/img/cli-tool-logos/zerotier.svg" /> ZeroTier {#zerotier}

[**ZeroTier**](https://www.zerotier.com/) creates virtual networks between devices, with Layer 2 support for LAN-like networking beyond remote shell access.

**Best suited for:** Teams that need a flexible virtual network for development hosts and other private services.

**Trade-offs:** Network membership and access rules require deliberate administration; direct peer connectivity is not guaranteed. SSH authentication remains separate.

**Get started:** Follow the [ZeroTier getting started guide](https://docs.zerotier.com/start/) to install the client, join both devices to a network, and authorize them. Connect with `ssh user@host` using the host's ZeroTier address, then attach to your remote multiplexer session.

### <ToolMark src="/img/cli-tool-logos/cloudflare.svg" /> Cloudflare Tunnel + Access {#cloudflare-tunnel-access}

[**Cloudflare Tunnel**](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/) connects a host to Cloudflare through an outbound tunnel; Cloudflare Access applies identity-based policies to the published application.

**Best suited for:** Teams already using Cloudflare Zero Trust that want identity-gated access without opening an inbound port on the host.

**Trade-offs:** Depends on Cloudflare's service and requires tunnel, DNS, and Access configuration. Non-HTTP SSH access needs client-side setup; SSH authentication and host hardening still matter.

**Get started:** [Install cloudflared](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/), configure a tunnel to the host's SSH service, and protect its hostname with an Access policy. Follow the [non-HTTP access guide](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/non-http/cloudflared-authentication/arbitrary-tcp/) for client configuration, then connect over SSH and attach to your remote multiplexer session.

## Browser Automation

### <ToolMark src="/img/cli-tool-logos/agent-browser.svg" /> agent-browser {#agent-browser}

[**agent-browser**](https://agent-browser.dev/) is a Rust-based CLI for browser automation designed specifically for AI agents. Native binary, cross-platform support, works with any agent that runs shell commands.

**Key differentiators:** Ref-based accessibility tree system returns compact snapshots with deterministic element references (`@e1`, `@e2`)—agents click by ref instead of fragile CSS selectors or XPath. Token-efficient output (200-400 tokens per snapshot vs 5,000-15,000 for full DOM) preserves agent context window. 50+ commands cover navigation, forms, screenshots, network inspection, and storage. Session support enables multiple isolated browser instances with separate authentication states. Native Rust CLI provides instant command parsing without Node.js or Python runtime overhead.

**Best suited for:** AI-assisted workflows where agents need to interact with web UIs—testing changes in browser, filling forms, extracting data, validating deployments. Engineers using CLI-based agents (Claude Code, Cursor CLI, Copilot CLI) who need browser automation without MCP server setup. Developers wanting deterministic element selection over screenshot-based visual parsing or brittle selector strategies.

**Trade-offs:** Ref-based selection requires snapshot before interaction (two commands minimum). Relies on accessibility tree, which may miss dynamically rendered content without proper ARIA attributes—ensure target applications have semantic markup.

**Example workflow:**

```bash narration="This run opens a page, snapshots the accessibility tree to obtain stable element references, clicks one by its reference, saves a screenshot and closes the browser. Clicking by reference avoids fragile selectors, and the snapshot must come first because references are assigned per snapshot."
agent-browser open example.com
agent-browser snapshot -i        # Returns refs: [ref=@e1] "Example Domain", [ref=@e2] "More information..."
agent-browser click @e2          # Click by ref—deterministic, no selector fragility
agent-browser screenshot page.png
agent-browser close
```

**Installation:**

```bash narration="agent-browser installs globally through npm, then verifies itself with a version check. Installation needs Node and a Chromium-based browser, either bundled or already on the system; because the tool is native Rust, it adds no Python or Node cost at run time."
# npm (recommended)
npm install -g agent-browser

# Verify installation
agent-browser --version
```

Requirements: Node.js 18+ for npm installation. Chromium-based browser (bundled or system Chrome).

:::tip Why Ref-Based Automation Wins
agent-browser's ref-based approach (`@e1`, `@e2`) produces deterministic element selection that outperforms selector-based alternatives. The accessibility tree snapshot captures semantic structure, not visual layout—agents understand what elements _are_ rather than where they appear on screen. This leads to more reliable automation that survives UI changes.
:::

---

**Related Course Content:**

- [Reliability Levers](/reliability-levers) - Multi-worktree workflows leveraging these CLI tools
- [Developer Tools: Terminals](/developer-tools/terminals) - Terminal recommendations for running these CLI tools efficiently
- [Developer Tools: MCP Servers](/developer-tools/mcp-servers) - Extend CLI agents with code research and web grounding
