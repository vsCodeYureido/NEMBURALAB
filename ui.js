console.log("UI Script Loaded");

// --- Custom Cursor Logic ---
const cursor = document.createElement('div');
cursor.className = 'cursor';
const follower = document.createElement('div');
follower.className = 'cursor-follower';

document.body.appendChild(cursor);
document.body.appendChild(follower);

let posX = 0, posY = 0;
let mouseX = 0, mouseY = 0;

// Smooth follow
setInterval(() => {
    posX += (mouseX - posX) / 9;
    posY += (mouseY - posY) / 9;

    follower.style.left = posX - 12 + 'px';
    follower.style.top = posY - 12 + 'px';

    cursor.style.left = mouseX - 4 + 'px';
    cursor.style.top = mouseY - 4 + 'px';
}, 10);

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// Hover effect for links and buttons
const interactables = document.querySelectorAll('a, button, .social-btn, .cta-button');
interactables.forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursor.classList.add('active');
        follower.classList.add('active');
    });
    el.addEventListener('mouseleave', () => {
        cursor.classList.remove('active');
        follower.classList.remove('active');
    });
});

// --- Page Transition ---
document.body.classList.add('loaded');
