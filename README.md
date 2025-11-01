# Discord Emoji Sender

A Chrome extension that enables saving and sending Discord Nitro emojis via image URLs, without requiring a Nitro subscription.

## Features
- **One-Click Emoji Sending**: Automatically inserts emoji image URLs into the message input when clicking emoji buttons
- **Auto Message Delivery**: Simulates keyboard events to send messages automatically after emoji insertion
- **Image Link Preservation**: Right-click any image to save its URL to your personal collection
- **Saved Emojis Panel**: Access your saved emojis through a dedicated panel in the emoji picker
- **Nitro-Free Usage**: Enjoy enhanced emoji functionality without Discord Nitro

## Installation
1. **Download** this repository to your local machine
2. Open Chrome and navigate to **Extensions** (`chrome://extensions/`)
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked** and select the extension folder
5. **Refresh Discord** in your browser and start using emojis instantly!

## What's New in v0.1.0

### New Features
- **Enhanced Image Saving**: Right-click any image in Discord to save its URL to your personal collection
- **Saved Emojis Panel**: A new panel appears alongside the emoji picker displaying your saved emojis
  - **Left-click** to instantly send saved emojis
  - **Right-click** to remove emojis from your collection

### Technical Updates
- Added Chrome Storage API integration for persistent emoji storage
- New `storage` permission in `manifest.json` to support data persistence
- Codes are refactored to enhance readability and maintainability

## How It Works

Discord automatically renders image URLs as embedded images in messages. This extension leverages this functionality by:

1. **Detecting Emoji Clicks**: Monitors user interactions with emoji buttons
2. **Extracting Image URLs**: Captures the underlying image source from clicked emojis
3. **Automating Message Composition**: Programmatically inserts the image URL into the message input
4. **Simulating User Actions**: Triggers keyboard events to send the message automatically

## Technical Implementation

The extension uses:
- **MutationObserver** to detect when Discord finishes loading
- **Event Listeners** to capture emoji clicks and right-click actions
- **Chrome Storage API** to persist saved emoji URLs
- **Programmatic Input Simulation** to insert text and trigger sending

## Disclaimer

> **Important Notice**: All code, comments, and documentation in this project (including this README) were generated with AI assistance (ChatGPT and DeepSeek).  
> 
> **Please Note**:
> - Use this extension at your own risk
> - This is a **third-party tool** for educational and personal use only
> - **Not officially affiliated with or endorsed by Discord Inc.**
> - Functionality may be affected by Discord interface updates

---

**Enjoy enhanced emoji functionality on Discord!**