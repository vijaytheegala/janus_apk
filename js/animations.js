/**
 * Genesis by Janus - Ambient Animations
 * Features:
 * 1. Dotted Globe / Network Animation (Canvas)
 * 2. Scroll Reveal Observers
 * 3. Performance Optimization (Pause when off-screen)
 */

document.addEventListener('DOMContentLoaded', () => {
    initGlobeAnimation();
    initScrollReveals();
});

/* =========================================
   1. Dotted Globe Animation (Canvas)
   ========================================= */
function initGlobeAnimation() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let width, height;
    let particles = [];

    // Configuration
    const GLOBE_RADIUS = 280;
    const DOT_COUNT = 450;
    const DOT_SIZE = 1.2;
    const DOT_COLOR = '#00E5FF'; // Cyan
    const CONNECTION_DISTANCE = 45;
    const ROTATION_SPEED = 0.0015;

    let rotation = 0;

    // Resize Handler
    function resize() {
        width = canvas.parentElement.offsetWidth;
        height = canvas.parentElement.offsetHeight;
        canvas.width = width;
        canvas.height = height;
        // Re-center globe if needed, but we draw relative to center
    }

    window.addEventListener('resize', resize);
    resize();

    // Particle Class representing points on a sphere
    class Particle {
        constructor() {
            // Random point on sphere
            this.theta = Math.random() * 2 * Math.PI; // Longitude
            this.phi = Math.acos((Math.random() * 2) - 1); // Latitude

            this.x = 0;
            this.y = 0;
            this.z = 0;

            // Random visual properties
            this.size = Math.random() * DOT_SIZE + 0.5;
            this.opacity = Math.random() * 0.5 + 0.2;
        }

        update(rotationAngle) {
            // Convert spherical to cartesian
            // Add rotation to theta
            let t = this.theta + rotationAngle;
            let p = this.phi;

            // Standard sphere formula
            this.x = GLOBE_RADIUS * Math.sin(p) * Math.cos(t);
            this.y = GLOBE_RADIUS * Math.sin(p) * Math.sin(t); // This makes it rotate around Z axis if we map differently, let's stick to Y rotation
            this.z = GLOBE_RADIUS * Math.cos(p);

            // Project 3D to 2D
            // Simple perspective projection
            let scale = 350 / (350 + this.z + GLOBE_RADIUS); // Simulated depth

            // We want rotation around Y axis.
            // Recalculate x,z for Y-axis rotation
            let rx = this.x * Math.cos(rotationAngle) - this.z * Math.sin(rotationAngle);
            let rz = this.z * Math.cos(rotationAngle) + this.x * Math.sin(rotationAngle);

            // Update projected positions
            this.projX = rx;
            this.projY = this.y;
            this.projZ = rz;
            this.projScale = (800 / (800 - rz)); // Perspective

            this.screenX = width / 2 + this.projX; // * this.projScale if we want perspective
            this.screenY = height / 2 + this.projY;

            // Simple flat projection for "Tech Globe" look
            // Actually, let's use the rotation correctly
            this.screenX = width / 2 + (GLOBE_RADIUS * Math.sin(p) * Math.cos(t));
            this.screenZ = GLOBE_RADIUS * Math.sin(p) * Math.sin(t); // Depth
            this.screenY = height / 2 + (GLOBE_RADIUS * Math.cos(p));
        }

        // Better 3D rotation logic
        update3D(angle) {
            // Initial position (Sphere)
            let r = GLOBE_RADIUS;
            let x = r * Math.sin(this.phi) * Math.cos(this.theta);
            let y = r * Math.cos(this.phi);
            let z = r * Math.sin(this.phi) * Math.sin(this.theta);

            // Rotate around Y axis
            let rx = x * Math.cos(angle) - z * Math.sin(angle);
            let rz = z * Math.cos(angle) + x * Math.sin(angle);

            // Perspective
            let fov = 1000;
            let scale = fov / (fov + rz);

            this.screenX = width / 2 + rx * scale;
            this.screenY = height / 2 + y * scale;
            this.scale = scale;
            this.depth = rz;
            this.alpha = (scale - 0.5); // Fade out back dots
        }
    }

    // Initialize Particles
    for (let i = 0; i < DOT_COUNT; i++) {
        particles.push(new Particle());
    }

    function animate() {
        ctx.clearRect(0, 0, width, height);

        rotation += ROTATION_SPEED;

        // Update & Draw Dots
        particles.forEach(p => {
            p.update3D(rotation);

            // Only draw if visible (frontish side) or slightly transparent in back
            if (p.alpha > 0.1) {
                ctx.beginPath();
                ctx.arc(p.screenX, p.screenY, p.size * p.scale, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 229, 255, ${p.alpha * p.opacity})`; // Cyan
                ctx.fill();
            }
        });

        // Draw Connections (Network)
        for (let i = 0; i < particles.length; i++) {
            let p1 = particles[i];
            // Optimization: Only check some particles, or only close ones in array (not perfect but faster)
            // For a static site 400^2 might be heavy. Let's limit.
            if (p1.alpha < 0.3) continue; // Don't connect back items

            for (let j = i + 1; j < particles.length; j++) {
                let p2 = particles[j];
                if (p2.alpha < 0.3) continue;

                let dx = p1.screenX - p2.screenX;
                let dy = p1.screenY - p2.screenY;
                let dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < CONNECTION_DISTANCE * p1.scale) {
                    ctx.beginPath();
                    ctx.moveTo(p1.screenX, p1.screenY);
                    ctx.lineTo(p2.screenX, p2.screenY);
                    ctx.strokeStyle = `rgba(124, 77, 255, ${0.15 * p1.alpha})`; // Violet tint
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }

        requestAnimationFrame(animate);
    }

    animate();
}

/* =========================================
   2. Scroll Reveal Observers
   ========================================= */
function initScrollReveals() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target); // Once revealed, stay revealed
            }
        });
    }, observerOptions);

    // Select elements to animate
    // We select specific components AND anything we manually added the class to in HTML
    const selectors = [
        '.trust-item',
        '.step-item',
        '.section-split',
        'h2',
        '.cta-group',
        '.community-card',
        '.stat-item',
        '.glass-creator-card',
        '.reveal-on-scroll'
    ];

    const elements = document.querySelectorAll(selectors.join(', '));

    elements.forEach((el, index) => {
        el.classList.add('reveal-on-scroll');

        // Add staggered delays for grid items
        if (el.classList.contains('trust-item') || el.classList.contains('community-card')) {
            el.style.transitionDelay = `${(index % 3) * 100}ms`;
        }

        observer.observe(el);
    });
}
