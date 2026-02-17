/**
 * AutoFill Pro - Background Worker
 * Handles installation and messaging orchestration
 */

chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        chrome.tabs.create({
            url: chrome.runtime.getURL('welcome.html')
        });
    }
    
    console.log('✅ AutoFill Pro Installed');
    
    // Initialize default theme if not set
    chrome.storage.sync.get(['theme'], (result) => {
        if (!result.theme) {
            chrome.storage.sync.set({ theme: 'dark' });
        }
    });
});

// For future expansion: Handle cross-tab messaging if needed
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'log') {
        console.log('[Content Log]:', message.payload);
        sendResponse({ status: 'logged' });
    }
});
