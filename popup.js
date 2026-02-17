document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const themeToggle = document.getElementById('themeToggle');
    const themeBtnIcon = document.getElementById('themeBtnIcon');
    const mainContainer = document.getElementById('mainContainer');
    const editBtn = document.getElementById('editBtn');
    const editBtnText = document.getElementById('editBtnText');
    const editBtnIcon = document.getElementById('editBtnIcon');
    const saveBtn = document.getElementById('saveBtn');
    const fillFormBtn = document.getElementById('fillFormBtn');
    const statusNotification = document.getElementById('statusNotification');
    const statusMessage = document.getElementById('statusMessage');
    const statusIcon = document.getElementById('statusIcon');

    const ALL_FIELDS = [
        'name', 'gender', 'dob', 'roll', 'college', 'course', 
        'batch', 'stream', 'tenth', 'twelfth', 'graduation', 
        'hasBacklog', 'backlogs', 'email', 'collegeEmail', 'phone', 
        'whatsapp', 'address', 'position', 'reason'
    ];

    // --- Tab Logic ---
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
        });
    });

    // --- Edit Mode Logic ---
    const toggleEditMode = (forceEdit = false) => {
        const isEditing = forceEdit || mainContainer.classList.contains('edit-mode-off');
        
        if (isEditing) {
            mainContainer.classList.remove('edit-mode-off');
            saveBtn.classList.remove('hidden');
            editBtnText.textContent = 'Cancel';
            editBtnIcon.textContent = '✖️';
        } else {
            mainContainer.classList.add('edit-mode-off');
            saveBtn.classList.add('hidden');
            editBtnText.textContent = 'Edit Profile';
            editBtnIcon.textContent = '✏️';
            // Reload to discard unsaved changes
            loadProfile();
        }
    };

    editBtn.addEventListener('click', () => toggleEditMode());

    // --- Theme Logic ---
    const setTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        themeBtnIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
        chrome.storage.sync.set({ theme });
    };

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        setTheme(currentTheme === 'dark' ? 'light' : 'dark');
    });

    // --- Data Persistence ---
    const loadProfile = () => {
        chrome.storage.sync.get([...ALL_FIELDS, 'theme'], (data) => {
            let hasData = false;
            ALL_FIELDS.forEach(field => {
                const el = document.getElementById(field);
                if (el && data[field]) {
                    el.value = data[field];
                    hasData = true;
                }
            });
            
            // If it's a new user (no data at all), start in edit mode
            if (!hasData) {
                mainContainer.classList.remove('edit-mode-off');
                saveBtn.classList.remove('hidden');
                editBtnText.textContent = 'Cancel';
                editBtnIcon.textContent = '✖️';
            }

            if (data.theme) setTheme(data.theme);
        });
    };

    const saveProfile = () => {
        const profileData = {};
        ALL_FIELDS.forEach(field => {
            const el = document.getElementById(field);
            if (el) profileData[field] = el.value;
        });

        chrome.storage.sync.set(profileData, () => {
            showStatus('Profile Saved Successfully!', 'success');
            // Exit edit mode on save
            mainContainer.classList.add('edit-mode-off');
            saveBtn.classList.add('hidden');
            editBtnText.textContent = 'Edit Profile';
            editBtnIcon.textContent = '✏️';
        });
    };

    // --- Interaction ---
    const showStatus = (msg, type) => {
        statusMessage.textContent = msg;
        statusIcon.textContent = type === 'success' ? '✅' : '❌';
        statusNotification.className = `status show ${type}`;
        setTimeout(() => {
            statusNotification.classList.remove('show');
        }, 3000);
    };

    const handleAutoFill = async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!tab || !tab.url.includes('docs.google.com/forms')) {
            showStatus('Please open a Google Form first.', 'error');
            return;
        }

        fillFormBtn.disabled = true;
        fillFormBtn.innerHTML = '<span>⏳</span><span>Filling...</span>';

        chrome.tabs.sendMessage(tab.id, { action: 'fillForm' }, (response) => {
            fillFormBtn.disabled = false;
            fillFormBtn.innerHTML = '<span>✨</span><span>Auto-Fill Form</span>';

            if (chrome.runtime.lastError) {
                showStatus('Refresh the page and try again.', 'error');
            } else if (response && response.success) {
                showStatus(`Filled ${response.count} fields!`, 'success');
                setTimeout(() => window.close(), 1500);
            } else {
                showStatus('No matching fields found.', 'error');
            }
        });
    };

    // --- Initializers ---
    loadProfile();
    saveBtn.addEventListener('click', saveProfile);
    fillFormBtn.addEventListener('click', handleAutoFill);
});
