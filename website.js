// Data for different demo profiles
const profiles = {
    personal: {
        name: "John Doe",
        email: "john@example.com",
        college: "Global University",
        roll: "22BAI70010"
    },
    academic: {
        name: "Jane Smith",
        email: "jane.s@uni.edu",
        college: "Tech Institute of Excellence",
        roll: "CS2024-045"
    }
};

// Handle Tab Switching
function switchDemoTab(tab) {
    // Update tab UI
    document.querySelectorAll('.demo-tab').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    // Update form values
    const data = profiles[tab];
    document.getElementById('demo-name').value = data.name;
    document.getElementById('demo-email').value = data.email;
    document.getElementById('demo-college').value = data.college;
    document.getElementById('demo-roll').value = data.roll;
}

// Handle Form Filling Simulation
document.getElementById('demoFillBtn').addEventListener('click', () => {
    const data = {
        name: document.getElementById('demo-name').value,
        email: document.getElementById('demo-email').value,
        college: document.getElementById('demo-college').value,
        roll: document.getElementById('demo-roll').value
    };

    const inputs = document.querySelectorAll('#liveTestForm input');
    const labels = document.querySelectorAll('#liveTestForm label');

    inputs.forEach((input, index) => {
        const labelText = labels[index].innerText.toLowerCase();
        
        // Simulate "sensing" delay
        setTimeout(() => {
            let valueToFill = "";
            
            if (labelText.includes('name')) valueToFill = data.name;
            else if (labelText.includes('email')) valueToFill = data.email;
            else if (labelText.includes('roll') || labelText.includes('uid')) valueToFill = data.roll;
            else if (labelText.includes('institution') || labelText.includes('college')) valueToFill = data.college;
            else if (labelText.includes('reason')) valueToFill = "NA";

            if (valueToFill) {
                input.value = valueToFill;
                input.classList.add('matched');
                
                // Remove matched class after animation
                setTimeout(() => {
                    input.classList.remove('matched');
                    input.style.borderColor = 'var(--primary)';
                    input.style.background = 'rgba(99, 102, 241, 0.05)';
                }, 1500);
            }
        }, index * 200);
    });
});

// Reset Demo Form
function resetDemo() {
    const inputs = document.querySelectorAll('#liveTestForm input');
    inputs.forEach(input => {
        input.value = "";
        input.style.borderColor = 'var(--glass-border)';
        input.style.background = 'rgba(255, 255, 255, 0.05)';
        input.classList.remove('matched');
    });
}

// Navbar scroll effect
window.addEventListener('scroll', () => {
    const nav = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        nav.style.padding = '1rem 0';
        nav.style.background = 'rgba(15, 23, 42, 0.95)';
    } else {
        nav.style.padding = '1.5rem 0';
        nav.style.background = 'rgba(15, 23, 42, 0.8)';
    }
});

// Reveal animations on scroll
const observerOptions = {
    threshold: 0.1
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

document.querySelectorAll('.feature-card, .demo-wrapper').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)';
    observer.observe(el);
});
