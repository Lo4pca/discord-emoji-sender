class DiscordEmojiSender {
  constructor() {
    this.SELECTORS = {
      MESSAGE_INPUT: 'div[role="textbox"][aria-label^="Message "]',
      EMOJI_BUTTON: 'button[data-type="emoji"]',
      EMOJI_POPUP: '[role="dialog"] [class*="emojiPicker"], [class*="EmojiPicker"]'
    };
    
    this.STORAGE_KEYS = {
      SAVED_IMAGES: 'savedImages'
    };
    
    this.TIMING = {
      SEND_DELAY: 50,
      TOAST_FADE: 1500,
      TOAST_REMOVE: 2000
    };
    this.initialize();
  }
  
  initialize() {
    this.waitForPageLoad();
  }
  
  waitForPageLoad() {
    console.log("[EmojiSender] Waiting for the Discord page to load...");

    //Using MutationObserver to monitor DOM changes
    //Determine whether the entire discord is loaded by checking whether the textbox at the bottom is loaded successfully
    const observer = new MutationObserver((mutations, obs) => {
      if (this.isDiscordLoaded()) {
        console.log("[EmojiSender] Discord loaded successfully");
        obs.disconnect();
        this.setupAllListeners();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  isDiscordLoaded() {
    return !!this.locateMessageInput();
  }

  setupAllListeners() {
    this.setupEmojiListeners();
    this.setupImageSaveListener();
    this.observeEmojiPopup();
  }
  
  setupEmojiListeners() {
    console.log("[EmojiSender] Setting the emoji button listener...");
    document.body.addEventListener('click', (event) => this.handleEmojiButtonClick(event), true);
    console.log("[EmojiSender] Finished setting the emoji button listener");
  }
  
  findEmojiUrl(clickedEmoji) {
    const img = clickedEmoji.querySelector('img');
    return img ? img.src : null;
  }
  
  locateMessageInput() {
    return document.querySelector(this.SELECTORS.MESSAGE_INPUT);
  }
  
  insertEmojiToInput(emojiUrl, messageInput) {
    console.log("[EmojiSender] Inserting Emoji URL:", emojiUrl);

    messageInput.focus();

    //Creates a text node and inserts (or appends) it into the current selection
    const textNode = document.createTextNode(emojiUrl + " ");
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0) {
      // Append directly when there is no selection
      messageInput.appendChild(textNode);
    } else {
      const range = selection.getRangeAt(0);

      // Ensure that it is in an insertable position (delete the current selection)
      range.deleteContents();
      range.insertNode(textNode);

      // Move caret to the end of the text node
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    // Fire beforeinput first (React may listen to it)
    const beforeEvt = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: emojiUrl
    });
    messageInput.dispatchEvent(beforeEvt);

    // Then trigger input
    const inputEvt = new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: emojiUrl
    });
    messageInput.dispatchEvent(inputEvt);
  }
  
  sendMessage() {
    const messageInput = this.locateMessageInput();
    if (!messageInput) {
        console.warn("[EmojiSender] Input box not found");
        return;
    }

    messageInput.focus();

    requestAnimationFrame(() => {
      if (!messageInput.textContent || !messageInput.textContent.trim()) {
        console.warn("[EmojiSender] The input box is empty, cancel sending");
        return;
      }

      const makeKeyEvent = (type) => new KeyboardEvent(type, {
        bubbles: true,
        cancelable: true,
        key: "Enter",
        code: "Enter",
        keyCode: 13,
        which: 13
      });

      messageInput.dispatchEvent(makeKeyEvent('keydown'));
      messageInput.dispatchEvent(makeKeyEvent('keypress'));
      messageInput.dispatchEvent(makeKeyEvent('keyup'));
    });
  }
  
  handleEmojiClick(button) {
    console.log("[EmojiSender] Emoji clicked:", button.dataset.name);

    const emojiUrl = this.findEmojiUrl(button);
    if (!emojiUrl) {
      console.warn("[EmojiSender] Emoji URL not found");
      return;
    }

    const messageInput = this.locateMessageInput();
    if (!messageInput) {
      console.warn("[EmojiSender] Input box not found");
      return;
    }

    this.insertEmojiToInput(emojiUrl, messageInput);
    setTimeout(() => this.sendMessage(), this.TIMING.SEND_DELAY);
  }

  setupImageSaveListener() {
    console.log('[EmojiSender] Setting image save listener...');
    document.body.addEventListener('mousedown', (event) => this.handleRightClick(event), true);
    console.log("[EmojiSender] Finished setting the image save listener");
  }

  saveImageUrl(url) {
    chrome.storage.local.get({ savedImages: [] }, (data) => {
      const images = data.savedImages;
      if (!images.includes(url)) {
        images.push(url);
        chrome.storage.local.set({ savedImages: images }, () => {
          console.log('[EmojiSender] Saved image URL:', url);
          this.showToast('✅ Saved emoji!');
        });
      } else {
        this.showToast('⚠️ Already saved');
      }
    });
  }

  showToast(msg) {
    const toast = document.createElement('div');
    toast.textContent = msg;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: 'rgba(0,0,0,0.7)',
      color: 'white',
      padding: '8px 12px',
      borderRadius: '8px',
      zIndex: 99999,
      fontSize: '14px',
      transition: 'opacity 0.5s'
    });
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; }, this.TIMING.TOAST_FADE);
    setTimeout(() => toast.remove(), this.TIMING.TOAST_REMOVE);
  }

  observeEmojiPopup() {
    const observer = new MutationObserver(() => {
      const popup = document.querySelector(
        this.SELECTORS.EMOJI_POPUP
      );
      if (!popup) return;

      if (popup && !document.getElementById('savedEmojiPanel')) {
        this.showSavedPanel();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  showSavedPanel() {
    chrome.storage.local.get({ [this.STORAGE_KEYS.SAVED_IMAGES]: [] }, (data) => {
      const urls = data[this.STORAGE_KEYS.SAVED_IMAGES] || [];
      if (urls.length === 0) return;

      this.removeExistingPanel();
      const panel = this.createSavedEmojiPanel(urls);
      document.body.appendChild(panel);
      this.setupPanelCleanup(panel);
    });
  }

  createSavedEmojiPanel(urls) {
    const panel = this.createDOMElement('div', {
      position: 'fixed',
      right: '10px',
      bottom: '120px',
      width: '250px',
      maxHeight: '250px',
      overflowY: 'auto',
      background: 'var(--background-floating, rgba(30,30,30,0.95))',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '10px',
      padding: '8px',
      zIndex: 999999,
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
    }, { id: 'savedEmojiPanel' });

    panel.appendChild(this.createPanelTitle());
    panel.appendChild(this.createEmojiGrid(urls));
    
    //Prevent Discord handles the button cause no actions
    panel.addEventListener('mousedown', (e) => e.stopPropagation());
    panel.addEventListener('click', (e) => e.stopPropagation());
    
    return panel;
  }

  createPanelTitle() {
    const title = this.createDOMElement('div', {
      fontSize: '13px',
      color: 'white',
      marginBottom: '6px',
      textAlign: 'center',
    });
    title.textContent = '⭐ Saved Emojis';
    return title;
  }

  createEmojiGrid(urls) {
    const grid = this.createDOMElement('div', {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, 32px)',
      gap: '6px',
    });

    urls.forEach((url, index) => {
      this.addEmojiToGrid(grid, url, index);
    });
    
    return grid;
  }

  addEmojiToGrid(grid, url, index) {
    if (typeof url !== 'string') {
      this.removeInvalidEmoji(index);
      return;
    }

    const img = this.createEmojiImage(url);
    grid.appendChild(img);
  }

  createEmojiImage(url) {
    const img = this.createDOMElement('img', {
      width: '32px',
      height: '32px',
      borderRadius: '6px',
      cursor: 'pointer'
    }, { src: url });

    img.addEventListener('click', () => this.useSavedEmoji(url));
    //Right click
    img.addEventListener('contextmenu', (e) => this.removeSavedEmoji(e, url));
    
    return img;
  }

  handleEmojiButtonClick(event) {
    const button = event.target.closest(this.SELECTORS.EMOJI_BUTTON);
    if (!button) return;
    
    if (!this.findEmojiUrl(button)) return;
    
    event.stopPropagation();
    this.handleEmojiClick(button);
  }

  handleRightClick(event) {
    if (event.button !== 2) return;
    
    const link = event.target.closest('a');
    if (!link || !link.href) return;
    
    this.saveImageUrl(link.href);
  }

  useSavedEmoji(url) {
    const input = this.locateMessageInput();
    if (input) {
      this.insertEmojiToInput(url, input);
      setTimeout(() => this.sendMessage(), this.TIMING.SEND_DELAY);
    }
  }

  removeSavedEmoji(event, url) {
    event.preventDefault();
    chrome.storage.local.get({ [this.STORAGE_KEYS.SAVED_IMAGES]: [] }, (data) => {
      const images = data[this.STORAGE_KEYS.SAVED_IMAGES].filter(u => u !== url);
      chrome.storage.local.set({ [this.STORAGE_KEYS.SAVED_IMAGES]: images }, () => {
        console.log('[EmojiSender] Deleted saved emoji:', url);
        event.target.remove();
        this.showToast('🗑️ Emoji removed');
      });
    });
  }

  removeInvalidEmoji(index) {
    chrome.storage.local.get({ [this.STORAGE_KEYS.SAVED_IMAGES]: [] }, (data) => {
      const images = data[this.STORAGE_KEYS.SAVED_IMAGES];
      images.splice(index, 1);
      chrome.storage.local.set({ [this.STORAGE_KEYS.SAVED_IMAGES]: images }, () => {
        console.log('[EmojiSender] Removed invalid saved emoji at index', index);
      });
    });
  }

  removeExistingPanel() {
    const oldPanel = document.getElementById('savedEmojiPanel');
    if (oldPanel) oldPanel.remove();
  }

  setupPanelCleanup(panel) {
    //Remove the panel when user closes the emoji picker
    const picker = document.querySelector(this.SELECTORS.EMOJI_POPUP);
    if (picker) {
      const observer = new MutationObserver(() => {
        if (!document.contains(picker)) {
          panel.remove();
          observer.disconnect();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  createDOMElement(tag, styles = {}, attributes = {}) {
    const element = document.createElement(tag);
    Object.assign(element.style, styles);
    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, value);
    });
    return element;
  }

  createToastElement(msg) {
    const toast = this.createDOMElement('div', {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: 'rgba(0,0,0,0.7)',
      color: 'white',
      padding: '8px 12px',
      borderRadius: '8px',
      zIndex: 99999,
      fontSize: '14px',
      transition: 'opacity 0.5s'
    });
    
    toast.textContent = msg;
    return toast;
  }
}

new DiscordEmojiSender();