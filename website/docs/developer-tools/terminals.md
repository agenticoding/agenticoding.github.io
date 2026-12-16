---
title: Modern Terminals for Multi-Agent Workflows
sidebar_label: Terminals
---

import ToolMark from '@site/src/components/VisualElements/ToolMark';

**Invest in customizing and tailoring your terminal environment just like you would with your IDE.** Multi-agent workflows mean managing multiple concurrent sessions, context-switching between agent instances, and monitoring long-running processes. Your terminal becomes mission-critical infrastructure, not just a command prompt.

The terminal is the foundation—pairing it with [modern CLI tools](/developer-tools/cli-tools) creates a complete development environment with IDE-level capabilities. For remote work, [terminal multiplexers](/developer-tools/cli-tools#session-management) keep sessions running on the host, while [connectivity tools](/developer-tools/cli-tools#connectivity--remote-access) provide access to it. Some terminals combine these roles.

## Why Modern Terminals Matter

Modern terminals offer IDE-level features—GPU acceleration, programmable layouts, rich scripting, and extensive customization—that legacy terminals can't match. For multi-agent workflows, these capabilities translate directly to productivity: smooth handling of rapid output streams, programmable session management, and visual customization for tracking different contexts.

## <ToolMark src="/img/terminal-logos/rex.png" mode="image" /> Rex {#rex}

[**Rex**](https://www.superlogical.com/rex) is a native terminal and multiplexer from Superlogical, co-founded by Mitchell Hashimoto, HashiCorp co-founder and creator of Terraform, Vagrant, and Ghostty. Its server runs your sessions independently of the app: start an agent on an always-on development machine from your laptop, close the laptop, and reconnect from your phone to check or answer it.

**Key differentiators:** Sessions, tabs, and split panes organize parallel agents, tests, and logs. Activity Mode groups work by status and provides notifications when agents need attention; status reporting requires program support. The [agent skill](https://www.superlogical.com/rex/docs/automate/agent-skill) (`rex skill setup`) lets Claude Code, Codex, OpenCode, Pi, and Antigravity CLI drive panes, run commands, and read results. Remote access uses SSH or [built-in Tailscale](https://www.superlogical.com/rex/docs/linux/remote-access); compare other [connectivity tools](/developer-tools/cli-tools#connectivity--remote-access). Rex restores layouts after a server restart and can resume supported programs.

:::tip Pi and Rex: Monitor and Resume Coding Agents
[Pi](/developer-tools/cli-coding-agents#pi) and Rex work well together for long-running coding sessions. Pi reports when it is working, waiting for input, finished, or has failed; Rex can show those states in Activity Mode using the [program status protocol](https://www.superlogical.com/rex/docs/build/program-status). After a Rex server restart, supported versions can also restore a Pi session using the [program resume protocol](https://www.superlogical.com/rex/docs/build/program-resume). Restoration starts a new process; it does not preserve the original process or guarantee recovery.

Pi creator Mario Zechner is an [investor in Superlogical](https://www.superlogical.com/vision), the company behind Rex. Pi implements the [status](https://github.com/earendil-works/pi/issues/10607) and [resume](https://github.com/earendil-works/pi/pull/12557) protocols developed around Superlogical's work.
:::

**Best suited for:** Developers running parallel or long-lived agents across machines and devices. A similar persistent workflow is possible with [tmux and SSH](/developer-tools/cli-tools#session-management); Rex integrates native clients, agent controls, and status reporting.

**Trade-offs:** Young project with a smaller ecosystem than established multiplexers. Native clients are available for Mac, iPhone, and iPad; Windows is in early access, while Linux and Android clients are in development. Servers also run on Linux, FreeBSD, and Windows. Rex is free, requires no account, and can be self-hosted.

## <ToolMark src="/img/terminal-logos/ghostty.svg" luminance /> Ghostty {#ghostty}

[**Ghostty**](https://ghostty.org) is a native, GPU-accelerated terminal written in Zig by Mitchell Hashimoto (HashiCorp co-founder), publicly released in December 2024. It follows a "zero configuration philosophy" while providing extensive customization through simple key-value config files.

**Key differentiators:** Built-in multiplexing (tabs, splits) reduces dependency on external multiplexers like tmux. Native integration using SwiftUI/AppKit on macOS and GTK on Linux. Automatic shell integration for complex prompt handling. Command palette for quick action access. Privacy-focused with no telemetry or cloud features—operates entirely offline.

**Best suited for:** Developers wanting to replace tmux with native terminal features. Teams prioritizing privacy and local-first workflows. Engineers who value native platform integration and sub-100ms startup times.

**Trade-offs:** Newer project (December 2024 public release) with growing community adoption—particularly strong on macOS—but smaller ecosystem than established terminals. Limited Windows support. Optimized for common workloads (scrolling plaintext, low style variation)—may perform poorly on synthetic stress tests with rapid style changes.

## <ToolMark src="/img/terminal-logos/kitty.svg" mode="image" darkImageTone="lift" /> Kitty {#kitty}

[**Kitty**](https://sw.kovidgoyal.net/kitty/) is a GPU-accelerated terminal created by Kovid Goyal (Calibre creator) that pioneered its own graphics protocol for rendering images and animations directly in the terminal. Cross-platform (Linux, macOS, BSD) with extensive feature set.

**Key differentiators:** Custom terminal graphics protocol enables inline images, GIFs, and rich media display. "Kittens"—Python scripts for extending functionality. Programmable tabs, splits, and layouts. Browse command history or last command output in pagers/editors. Visual selection and simultaneous input across multiple windows.

**Best suited for:** Developers needing rich media capabilities (data visualization, image previews in file managers). Engineers who script workflows in Python. Teams building custom terminal tooling with the Kitty graphics protocol.

**Trade-offs:** Higher input latency compared to Alacritty and other minimalist terminals. Feature complexity can be overwhelming for minimalist preferences. Established project (2017) with active development and substantial community adoption.

## <ToolMark src="/img/terminal-logos/prompt.svg" /> Prompt {#prompt}

[**Prompt**](https://panic.com/prompt/) is Panic's native terminal for Mac, iPhone, iPad, and Apple Vision Pro. Connect to a development machine from your phone to check on an agent or respond to a question; local shells are also available on Mac.

**Key differentiators:** SSH, Mosh, and Eternal Terminal support remote connections, including on unreliable networks. A configurable mobile keyboard and reusable command clips make touch input practical. Jump hosts and agent forwarding support remote access through intermediate machines. Optional Panic Sync shares servers, credentials, and clips across devices.

**Best suited for:** Developers who want a native Apple client for remote terminal work, especially from a phone or tablet. Pair Prompt with [tmux](/developer-tools/cli-tools#session-management) to manage persistent sessions on the remote host.

**Trade-offs:** Apple platforms only and closed source. Unlike [Rex](#rex), Prompt does not provide an integrated agent-aware session server or agent status reporting; connection recovery alone is not session management. The [US App Store](https://apps.apple.com/us/app/prompt-3/id1594420480) lists paid annual and one-time options; prices vary by region.

## <ToolMark src="/img/terminal-logos/wezterm.svg" mode="image" imageTone="foreground" /> WezTerm {#wezterm}

[**WezTerm**](https://wezterm.org) is a GPU-accelerated, cross-platform terminal and multiplexer implemented in Rust. Configured entirely through Lua scripting for maximum programmability.

**Key differentiators:** Lua configuration enables dynamic session setups, automated layouts, and conditional logic. Integrated multiplexer with persistent sessions, panes, tabs, and windows. First-class SSH integration treats remote servers like local terminals. Workspace grouping for project-based context switching. Hot-reload configuration without restarts.

**Best suited for:** Developers working across multiple platforms needing consistent environments. Engineers with complex remote workflows can compare its multiplexer with [tmux and Zellij](/developer-tools/cli-tools#session-management) and use [connectivity tools](/developer-tools/cli-tools#connectivity--remote-access) to reach private hosts. Teams that script their development environment setup. Neovim users wanting tight terminal-editor integration.

**Trade-offs:** Lua learning curve for advanced customization. Session persistence not as robust as tmux's automatic restore. Actively maintained with steady development and dedicated cross-platform user base.

## <ToolMark src="/img/terminal-logos/alacritty.svg" mode="image" /> Alacritty {#alacritty}

[**Alacritty**](https://alacritty.org) is a minimalist, OpenGL-accelerated terminal written in Rust with a "performance first" philosophy. Intentionally feature-minimal.

**Key differentiators:** Extremely low input latency among GPU-accelerated terminals (measured ~7ms average input lag). Text-based configuration (YAML/TOML). Advanced "hint" system using regex patterns to make terminal text actionable (e.g., click filename:line to open in editor). Aims for maximum framerate, showing intermediate paint states for visual tracking.

**Best suited for:** Performance purists who prioritize raw speed. Developers already using tmux or Zellij for multiplexing. Engineers who prefer Unix philosophy (do one thing well) and compose features from external tools.

**Trade-offs:** No built-in tabs, splits, or multiplexing—requires external tools. No inline image support or graphics protocol. Configuration limited to text files (no scripting). Minimalism means more manual setup for advanced workflows. Widely adopted as the performance benchmark among modern terminals, with mature ecosystem (2017) and active maintenance.

## <ToolMark src="/img/terminal-logos/iterm2.png" mode="image" imageTone="foreground" imageFrame /> iTerm2 {#iterm2}

[**iTerm2**](https://iterm2.com) is a feature-rich terminal emulator for macOS, widely regarded as the most popular third-party terminal on the platform. While not GPU-accelerated, it offers extensive functionality that has made it the default choice for macOS developers for over a decade.

**Key differentiators:** Multi-pane management with simultaneous input across all panes. Recent AI Chat feature for explaining command output and adding annotations. Shell integration with semantic history—click filenames to open in editors. Extensive theming with color schemes, fonts, transparency, and background images. Robust SSH integration with configurable profiles and direct file downloads.

**Best suited for:** macOS developers wanting a mature, battle-tested terminal. Teams that prioritize stability and extensive documentation over cutting-edge features. Engineers already invested in the macOS ecosystem who don't need cross-platform compatibility.

**Trade-offs:** macOS-only—no Linux or Windows support. Not GPU-accelerated, though performance is adequate for most workflows. Larger resource footprint than minimalist terminals like Alacritty. Mature project (2006) with extensive community adoption and active development.

## <ToolMark src="/img/terminal-logos/warp.svg" /> Warp {#warp}

[**Warp**](https://www.warp.dev) is a Rust-based, GPU-accelerated terminal with native AI integration. Built for modern development workflows with built-in collaboration features and AI-powered assistance. Cross-platform (macOS, Windows, Linux).

**Key differentiators:** Native AI assistant integrated directly into the terminal—provides command suggestions, debugging help, and natural language command generation using frontier models (OpenAI, Anthropic, Google). Block-oriented interface organizes commands and outputs into discrete, shareable units. Collaboration features via "Warp Drive" for sharing command workflows and notebooks across teams. AI credits system (150 AI credits/month for first 2 months, then 75/month on free tier). Command palette and modern UX focused on discoverability.

**Best suited for:** Developers prioritizing AI-powered workflows and tight terminal integration. Teams collaborating on command-line workflows and debugging sessions. Engineers who value block-based organization for tracking multi-agent sessions. Users willing to trade open-source principles and privacy considerations for AI productivity features.

**Trade-offs:** Freemium/commercial model—free tier limited to 75 AI credits/month; paid plans start at $20/month (Build: 1,500 credits) scaling to $50+/user/month for Business/Enterprise features. Closed source—proprietary codebase; company stated "likely never be open source" (2025). Cannot audit security or self-patch. Privacy concerns—optional telemetry and cloud storage for AI features; terminal content, AI inputs/outputs may be stored on GCP servers when using cloud features (SOC 2 compliant with encryption at rest/transit). Login optional as of November 2024, but required for cloud features (AI, Drive, history sync). Internet dependency for AI features—limited offline functionality compared to traditional terminals. Active development with growing community adoption, particularly among developers integrating AI into workflows.

## <ToolMark src="/img/terminal-logos/windows-terminal.svg" mode="image" /> Windows Terminal {#windows-terminal}

[**Windows Terminal**](https://aka.ms/terminal) is Microsoft's modern, GPU-accelerated terminal application for Windows. Pre-installed on Windows 11 and Windows Server 2025, it serves as the default modern terminal experience for the Windows ecosystem.

**Key differentiators:** Multi-shell support hosting Command Prompt, PowerShell, Azure Cloud Shell, and WSL distributions in a unified interface. Tab tearout for dragging tabs between windows. GPU-accelerated text rendering. Extensive customization including themes, background images, and keybindings. Native Windows integration with Settings app and WinGet package manager.

**Best suited for:** Windows developers and system administrators. Teams working with WSL for Linux development on Windows. Engineers in Microsoft-centric environments needing PowerShell, Azure CLI, and CMD access.

**Trade-offs:** Windows-only—no macOS or Linux support. Fewer advanced features than cross-platform alternatives (no built-in multiplexing beyond tabs). Update cycle tied to Windows releases, though available via Microsoft Store. Mature project with active development and extensive adoption as the standard Windows terminal.

## <ToolMark src="/img/terminal-logos/wave-terminal.svg" /> Wave Terminal {#wave-terminal}

[**Wave Terminal**](https://www.waveterm.dev) is an open-source, AI-native terminal emulator with GPU acceleration. Cross-platform (macOS, Windows, Linux), it offers AI-powered features without the privacy trade-offs of closed-source alternatives.

**Key differentiators:** Integrated AI chat supporting multiple models (OpenAI, Anthropic, local models via Ollama). Command Blocks for isolating, monitoring, and auto-closing individual commands. Built-in editor for local and remote files. File preview for Markdown, images, and video. Inline web browser. No login required—operates entirely with user-provided API keys.

**Best suited for:** Developers wanting AI-native workflows without Warp's closed-source and privacy concerns. Teams requiring open-source tooling for compliance or auditability. Engineers who prefer bringing their own API keys rather than subscription models.

**Trade-offs:** Newer project (2024) with smaller community than established terminals. AI features require external API keys and associated costs. More complex interface than traditional terminals—steeper learning curve. Active development with growing adoption among privacy-conscious developers.
