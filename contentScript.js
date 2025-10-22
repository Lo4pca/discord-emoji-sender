class DiscordEmojiSender {
  constructor() {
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
      const messageInput = this.locateMessageInput();
      if (messageInput) {
        console.log("[EmojiSender] Discord loaded successfully");
        obs.disconnect();
        this.setupEmojiListeners();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
  
  setupEmojiListeners() {
    console.log("[EmojiSender] Setting the emoji button listener...");
    document.body.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-type="emoji"]');
        if (!button) return;
        //Regular emojis
        if (!this.findEmojiUrl(button)) return;
        event.stopPropagation();
        this.handleEmojiClick(button);
    },true); //Listen during the capture phase, otherwise Discord will handle the event first.
    console.log("[EmojiSender] Finished setting the emoji button listener");
  }
  
  findEmojiUrl(clickedEmoji) {
    const img = clickedEmoji.querySelector('img');
    return img ? img.src : null;
  }
  
  locateMessageInput() {
    return document.querySelector('div[role="textbox"][aria-label^="Message "]');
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
    setTimeout(() => this.sendMessage(), 50);
  }
}

new DiscordEmojiSender();