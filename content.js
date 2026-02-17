/**
 * AutoFill Pro - Smart Form Sensing Engine
 * (c) 2026 Smart Solutions
 */

const ENGINE_CONFIG = {
    highlightColor: 'rgba(99, 102, 241, 0.15)',
    animationDuration: 1000
};

const KEYWORD_MAP = {
    // Categories with their weighted keywords
    collegeEmail: {
        high: ['College Email', 'Official Email', 'University Email', 'Institute Email', 'Institutional Email'],
        medium: ['official email id', 'college email id']
    },
    email: {
        high: ['Personal Email ID(not college domain)', 'Personal Email', 'Email Address', 'E-mail Address', 'Personal Mail'],
        medium: ['Email ID', 'Email', 'E-mail', 'Mail']
    },
    name: {
        high: ['student full name', 'candidate name', 'applicant name', 'full name'],
        medium: ['name', 'student name', 'your name']
    },
    roll: {
        high: ['university roll number', 'university roll no', 'uid no', 'uid number', 'student uid'],
        medium: ['uid', 'roll number', 'roll no']
    },
    gender: {
        high: ['student gender', 'gender', 'sex'],
        medium: []
    },
    dob: {
        high: ['date of birth', 'dob', 'birth date'],
        medium: ['birth']
    },
    college: {
        high: ['college name', 'university name', 'institute name', 'institution name'],
        medium: ['college', 'university', 'school', 'institute']
    },
    course: {
        high: ['course', 'degree', 'program', 'programme'],
        medium: []
    },
    batch: {
        high: ['graduation year', 'year of passing', 'passing batch'],
        medium: ['batch']
    },
    stream: {
        high: ['current stream', 'stream', 'branch', 'specialization', 'major'],
        medium: []
    },
    tenth: {
        high: ['10th percentage', '10th %', 'tenth percentage', 'secondary school percentage'],
        medium: ['10th', 'ssc', 'tenth']
    },
    twelfth: {
        high: ['12th percentage', '12th %', 'twelfth percentage', 'senior secondary percentage'],
        medium: ['12th', 'hsc', 'twelfth']
    },
    graduation: {
        high: ['graduation percentage', 'graduation %', 'degree percentage', 'cgpa', 'aggregate'],
        medium: ['graduation']
    },
    hasBacklog: {
        high: ['Any Active Backlog', 'do you have any active backlog', 'any active backlogs'],
        medium: []
    },
    backlogs: {
        high: ['number of active backlogs', 'no of active backlogs', 'total backlogs'],
        medium: ['backlog', 'backlogs']
    },
    phone: {
        high: ['primary mobile number', 'primary phone number', 'mobile number', 'contact number'],
        medium: ['phone', 'mobile', 'contact']
    },
    whatsapp: {
        high: ['whatsapp number', 'whatsapp no'],
        medium: ['whatsapp']
    },
    address: {
        high: ['full address', 'permanent address', 'residential address'],
        medium: ['address', 'location']
    },
    position: {
        high: ['position applying for', 'position applied for', 'job profile'],
        medium: ['position', 'applying for']
    },
    noRegistrationReason: {
        high: ['share a valid reason', 'reason for no registration', 'mention the reason', 'If No share a valid reason'],
        medium: ['reason']
    }
};

class FormSensingEngine {
    constructor() {
        this.profile = {};
        this.filledCount = 0;
    }

    async init() {
        this.profile = await this.getStorageData();
    }

    getStorageData() {
        return new Promise(resolve => {
            chrome.storage.sync.get(null, resolve);
        });
    }

    normalize(text) {
        return (text || '').toLowerCase().trim().replace(/[^a-z0-9\s]/g, '');
    }

    matchKey(labelText) {
        const normalizedLabel = this.normalize(labelText);
        if (!normalizedLabel) return null;

        let bestKey = null;
        let highestScore = 0;

        for (const [key, weights] of Object.entries(KEYWORD_MAP)) {
            let score = 0;
            
            // High priority matches (usually multi-word or very specific)
            for (const kw of weights.high) {
                const nKw = this.normalize(kw);
                if (normalizedLabel === nKw) score += 100; // Exact match
                else if (normalizedLabel.includes(nKw)) score += 50; // Partial match
            }

            // Medium priority matches (shorter words)
            for (const kw of weights.medium) {
                const nKw = this.normalize(kw);
                // Use word boundaries for short keywords to prevent "valid" matching "id"
                const regex = new RegExp(`\\b${nKw}\\b`, 'i');
                if (normalizedLabel === nKw) score += 30;
                else if (regex.test(labelText.toLowerCase())) score += 20;
            }

            if (score > highestScore) {
                highestScore = score;
                bestKey = key;
            }
        }

        // Tiered fallback: If we matched 'collegeEmail' but no data exists, try 'email'
        if (bestKey === 'collegeEmail' && !this.profile[bestKey]) {
            return 'email';
        }

        return (highestScore > 0) ? bestKey : null;
    }

    // Strict cleaning based on form field requirements
    cleanValue(key, value, fullLabel = '') {
        const labelText = fullLabel.toLowerCase();
        
        // Image requirement: "Position Applying for? (Fill NA if not available)"
        if ((key === 'position' || key === 'noRegistrationReason') && (!value || value.toString().trim() === '')) {
            return 'NA';
        }

        if (!value) return '';

        // Image requirement: "UID - NO Special characters - CAPITAL letters - No spaces/hyphens"
        if (key === 'roll' && (labelText.includes('uid') || labelText.includes('special characters'))) {
            return value.toString().replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        }

        if (key === 'email' || key === 'collegeEmail') {
            return value.toString().trim().toLowerCase();
        }

        // Percentage cleaning (ensure numeric if possible)
        if (['tenth', 'twelfth', 'graduation'].includes(key)) {
            const num = value.toString().replace(/[^0-9.]/g, '');
            return num || value;
        }

        return value;
    }

    async fill() {
        this.filledCount = 0;
        
        // 1. Handle Text Inputs & Textareas
        this.handleTextInputs();
        
        // 2. Handle Google Form Radios
        this.handleRadios();
        
        // 3. Handle Google Form Checkboxes
        this.handleCheckboxes();
        
        // 4. Handle Google Form Dropdowns
        this.handleDropdowns();

        return { success: this.filledCount > 0, count: this.filledCount };
    }

    visualFeedback(element) {
        if (!element) return;
        const originalTransition = element.style.transition;
        const originalBg = element.style.backgroundColor;

        element.style.transition = `all ${ENGINE_CONFIG.animationDuration}ms ease`;
        element.style.backgroundColor = ENGINE_CONFIG.highlightColor;

        setTimeout(() => {
            element.style.backgroundColor = originalBg;
            element.style.transition = originalTransition;
        }, ENGINE_CONFIG.animationDuration);
    }

    triggerEvents(element) {
        const events = ['input', 'change', 'blur'];
        events.forEach(name => {
            element.dispatchEvent(new Event(name, { bubbles: true, cancelable: true }));
        });
        
        try {
            const inputEvent = new InputEvent('input', { bubbles: true, cancelable: true, data: element.value });
            element.dispatchEvent(inputEvent);
        } catch(e) {}
    }

    handleTextInputs() {
        const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="number"], input[type="date"], textarea, [contenteditable="true"]');
        
        inputs.forEach(input => {
            const container = input.closest('[role="listitem"], .freebirdFormviewerViewItemsItemItem, .geS5ne, .MvrH9b');
            if (!container) return;

            const labelEl = container.querySelector('[role="heading"], .freebirdFormviewerComponentsQuestionBaseTitle, .M7Me, .lBOfP');
            const labelText = labelEl ? labelEl.innerText : '';
            const key = this.matchKey(labelText);

            if (key) {
                const cleanedValue = this.cleanValue(key, this.profile[key], labelText);
                if (!cleanedValue) return;

                if (input.isContentEditable || input.getAttribute('contenteditable') === 'true') {
                    input.focus();
                    input.innerText = cleanedValue;
                } else {
                    input.value = cleanedValue;
                }
                
                this.triggerEvents(input);
                this.visualFeedback(input);
                this.filledCount++;
            }
        });
    }

    handleRadios() {
        const radioGroups = document.querySelectorAll('[role="listitem"], .freebirdFormviewerViewItemsItemItem, .geS5ne, .MvrH9b');
        
        radioGroups.forEach(group => {
            const labelEl = group.querySelector('[role="heading"], .freebirdFormviewerComponentsQuestionBaseTitle, .M7Me, .lBOfP');
            if (!labelEl) return;
            
            const key = this.matchKey(labelEl.innerText);
            if (!key || !this.profile[key]) return;

            const radios = group.querySelectorAll('[role="radio"]');
            const targetValue = this.profile[key].toString().toLowerCase();

            // Find best matching radio (exact match first, then includes)
            let bestOption = null;
            for (const radio of radios) {
                const radioText = (radio.innerText || radio.getAttribute('aria-label') || '').toLowerCase();
                if (radioText === targetValue) {
                    bestOption = radio;
                    break;
                }
                if (radioText.includes(targetValue) || targetValue.includes(radioText)) {
                    bestOption = radio;
                }
            }

            if (bestOption) {
                bestOption.click();
                this.visualFeedback(bestOption);
                this.filledCount++;
            }
        });
    }

    handleCheckboxes() {
        const checkboxGroups = document.querySelectorAll('[role="listitem"], .freebirdFormviewerViewItemsItemItem, .geS5ne, .MvrH9b');
        
        checkboxGroups.forEach(group => {
            const labelEl = group.querySelector('[role="heading"], .freebirdFormviewerComponentsQuestionBaseTitle, .M7Me, .lBOfP');
            if (!labelEl) return;
            
            const key = this.matchKey(labelEl.innerText);
            if (!key || !this.profile[key]) return;

            const checkboxes = group.querySelectorAll('[role="checkbox"]');
            const targetValue = this.profile[key].toString().toLowerCase();

            checkboxes.forEach(cb => {
                const cbText = (cb.innerText || cb.getAttribute('aria-label') || '').toLowerCase();
                if (cbText.includes(targetValue) || targetValue.includes(cbText)) {
                    if (cb.getAttribute('aria-checked') !== 'true') {
                        cb.click();
                    }
                    this.visualFeedback(cb);
                    this.filledCount++;
                }
            });
        });
    }

    handleDropdowns() {
        const dropdowns = document.querySelectorAll('[role="listbox"]');
        
        dropdowns.forEach(dd => {
            const container = dd.closest('[role="listitem"], .freebirdFormviewerViewItemsItemItem, .geS5ne, .MvrH9b');
            if (!container) return;

            const labelEl = container.querySelector('[role="heading"], .freebirdFormviewerComponentsQuestionBaseTitle, .M7Me, .lBOfP');
            const key = this.matchKey(labelEl ? labelEl.innerText : '');

            if (key && this.profile[key]) {
                const targetValue = this.profile[key].toString().toLowerCase();
                
                dd.click();
                
                setTimeout(() => {
                    const options = document.querySelectorAll('[role="option"]');
                    let found = false;
                    options.forEach(opt => {
                        if (found) return;
                        const optText = (opt.innerText || '').toLowerCase();
                        if (optText.includes(targetValue)) {
                            opt.click();
                            this.visualFeedback(dd);
                            this.filledCount++;
                            found = true;
                        }
                    });
                    document.body.click();
                }, 300);
            }
        });
    }
}

// Global listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'fillForm') {
        const engine = new FormSensingEngine();
        engine.init().then(() => {
            engine.fill().then(result => {
                sendResponse(result);
            });
        });
        return true; 
    }
});

console.log('🚀 AutoFill Pro Engine Loaded');
