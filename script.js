try {

    /* -----------------------------------------------
       API PLAYGROUND TAB SWITCHING
    ----------------------------------------------- */
    const apiBtns = document.querySelectorAll('.api-btn');
    const apiTabs = document.querySelectorAll('.api-tab-content');
    const statusPill = document.querySelector('.window-status-pill');

    if (apiBtns.length && apiTabs.length) {
        apiBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-tab');

                // Toggle active buttons
                apiBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Toggle active content pane
                apiTabs.forEach(tab => {
                    tab.classList.remove('active');
                    if (tab.id === `tab-${targetTab}`) {
                        tab.classList.add('active');
                    }
                });

                // Flash status code on change
                if (statusPill) {
                    statusPill.textContent = 'status: 200 OK';
                    statusPill.style.background = '#d1fae5';
                    statusPill.style.color = '#065f46';
                }
            });
        });
    }

    /* -----------------------------------------------
       HERO BACKGROUND — Interactive Gravity Grid Canvas
    ----------------------------------------------- */
    const canvas = document.getElementById('hero-canvas');
    const sparkCanvas = document.getElementById('spark-canvas');

    if (canvas) {
        const ctx = canvas.getContext('2d');
        const sparkCtx = sparkCanvas ? sparkCanvas.getContext('2d') : null;

        let mouse = { x: null, y: null, radius: 200 };
        let gridSpacing = 45; // space between grid lines
        let time = 0;
        let sparks = [];
        let logicalWidth = 0;
        let logicalHeight = 0;
        let nodes = [];
        let waveX = [];
        let waveY = [];
        let sparkDirty = false;

        // ReactBits ClickSpark Configuration Props
        const sparkColor = '#8b5cf6'; // Theme-matching purple
        const sparkSize = 12;
        const sparkRadius = 18;
        const sparkCount = 8;
        const duration = 400;
        const easing = 'ease-out';
        const extraScale = 1.0;

        const easeFunc = (t) => {
            switch (easing) {
                case 'linear':
                    return t;
                case 'ease-in':
                    return t * t;
                case 'ease-in-out':
                    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
                default: // 'ease-out'
                    return t * (2 - t);
            }
        };

        const resizeCanvas = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = window.innerWidth;
            const h = window.innerHeight;
            logicalWidth = w;
            logicalHeight = h;
            const cols = Math.ceil(w / gridSpacing) + 1;
            const rows = Math.ceil(h / gridSpacing) + 1;
            nodes = Array.from({ length: rows }, () =>
                Array.from({ length: cols }, () => ({ x: 0, y: 0 })));
            waveX = new Float64Array(rows);
            waveY = new Float64Array(cols);
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            canvas.style.width = `${w}px`;
            canvas.style.height = `${h}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            if (sparkCanvas) {
                sparkCanvas.width = w * dpr;
                sparkCanvas.height = h * dpr;
                sparkCanvas.style.width = `${w}px`;
                sparkCanvas.style.height = `${h}px`;
                if (sparkCtx) sparkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
        };

        const drawGrid = () => {
            ctx.clearRect(0, 0, logicalWidth, logicalHeight);

            const cols = Math.ceil(logicalWidth / gridSpacing) + 1;
            const rows = Math.ceil(logicalHeight / gridSpacing) + 1;

            // Reuse the grid and compute each wave once per row/column.
            // This preserves every point while avoiding thousands of allocations per frame.
            for (let r = 0; r < rows; r++) {
                waveX[r] = Math.sin(time * 0.02 + r * gridSpacing * 0.005) * 4;
            }
            for (let c = 0; c < cols; c++) {
                waveY[c] = Math.cos(time * 0.02 + c * gridSpacing * 0.005) * 4;
            }

            // Calculate grid nodes with distortion
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const origX = c * gridSpacing;
                    const origY = r * gridSpacing;

                    let x = origX;
                    let y = origY;

                    // Faint breathing wave animation
                    x += waveX[r];
                    y += waveY[c];

                    // Mouse distortion (fixed coords since canvas is full screen)
                    if (mouse.x !== null && mouse.y !== null) {
                        const dx = x - mouse.x;
                        const dy = y - mouse.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < mouse.radius) {
                            const force = (mouse.radius - dist) / mouse.radius;
                            const angle = Math.atan2(dy, dx);
                            const intensity = force * force * 35;
                            x += Math.cos(angle) * intensity;
                            y += Math.sin(angle) * intensity;
                        }
                    }

                    nodes[r][c].x = x;
                    nodes[r][c].y = y;
                }
            }

            // Draw Horizontal Lines
            for (let r = 0; r < rows; r++) {
                ctx.beginPath();
                ctx.moveTo(nodes[r][0].x, nodes[r][0].y);
                for (let c = 1; c < cols; c++) {
                    ctx.lineTo(nodes[r][c].x, nodes[r][c].y);
                }
                ctx.strokeStyle = 'rgba(139, 92, 246, 0.28)'; // Defined violet (brighter opacity)
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }

            // Draw Vertical Lines
            for (let c = 0; c < cols; c++) {
                ctx.beginPath();
                ctx.moveTo(nodes[0][c].x, nodes[0][c].y);
                for (let r = 1; r < rows; r++) {
                    ctx.lineTo(nodes[r][c].x, nodes[r][c].y);
                }
                ctx.strokeStyle = 'rgba(99, 102, 241, 0.28)'; // Defined indigo (brighter opacity)
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }

            // Draw faint highlight points close to the mouse
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const node = nodes[r][c];
                    if (mouse.x !== null && mouse.y !== null) {
                        const dx = node.x - mouse.x;
                        const dy = node.y - mouse.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < mouse.radius) {
                            const alpha = (1 - (dist / mouse.radius)) * 0.65;
                            ctx.beginPath();
                            ctx.arc(node.x, node.y, 2.5, 0, Math.PI * 2);
                            ctx.fillStyle = `rgba(139, 92, 246, ${alpha})`;
                            ctx.fill();
                        }
                    }
                }
            }
        };

        const animate = () => {
            if (!document.hidden && !document.body.classList.contains('intro-loading')) {
                time++;
                drawGrid();
            }

            // Render ReactBits ClickSpark animation frame on dedicated top-level sparkCanvas
            if (sparkCtx && (sparks.length || sparkDirty)) {
                sparkCtx.clearRect(0, 0, logicalWidth, logicalHeight);
                const now = performance.now();
                sparks = sparks.filter(spark => {
                    const elapsed = now - spark.startTime;
                    if (elapsed >= duration) {
                        return false;
                    }

                    const progress = elapsed / duration;
                    const eased = easeFunc(progress);

                    const distance = eased * sparkRadius * extraScale;
                    const lineLength = sparkSize * (1 - eased);

                    const x1 = spark.x + distance * Math.cos(spark.angle);
                    const y1 = spark.y + distance * Math.sin(spark.angle);
                    const x2 = spark.x + (distance + lineLength) * Math.cos(spark.angle);
                    const y2 = spark.y + (distance + lineLength) * Math.sin(spark.angle);

                    sparkCtx.strokeStyle = sparkColor;
                    sparkCtx.lineWidth = 2.8;
                    sparkCtx.beginPath();
                    sparkCtx.moveTo(x1, y1);
                    sparkCtx.lineTo(x2, y2);
                    sparkCtx.stroke();

                    return true;
                });
                // One last clear removes the final spark; idle frames do no canvas work.
                sparkDirty = sparks.length > 0;
            }

            requestAnimationFrame(animate);
        };

        window.addEventListener('resize', () => {
            resizeCanvas();
            drawGrid();
        });

        window.addEventListener('mousemove', e => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        });

        window.addEventListener('mouseleave', () => {
            mouse.x = null;
            mouse.y = null;
        });

        window.addEventListener('click', e => {
            const x = e.clientX;
            const y = e.clientY;

            const now = performance.now();
            const newSparks = Array.from({ length: sparkCount }, (_, i) => ({
                x,
                y,
                angle: (2 * Math.PI * i) / sparkCount,
                startTime: now
            }));

            sparks.push(...newSparks);
        });

        resizeCanvas();
        animate();
    }

    /* -----------------------------------------------
       ANIMATED SECTION BACKGROUNDS — mouse tracking
    ----------------------------------------------- */
    const initAnimatedBackgrounds = () => {
        document.querySelectorAll('.animated-background-section').forEach(section => {
            if (!section.querySelector('.animated-background')) {
                const bg = document.createElement('div');
                bg.className = 'animated-background';
                section.insertBefore(bg, section.firstChild);
            }
        });

        const backgrounds = Array.from(document.querySelectorAll('.animated-background'));
        let pendingFrame = null;
        let pointer = null;
        const update = () => {
            pendingFrame = null;
            // Batch all reads before writes. High-frequency input produces one update per frame.
            const measurements = backgrounds.map(bg => ({ bg, rect: bg.parentElement.getBoundingClientRect() }));
            measurements.forEach(({ bg, rect }) => {
                if (pointer) {
                    const y = pointer.y - rect.top;
                    if (y > -100 && y < rect.height + 100) {
                        bg.style.setProperty('--x', `${pointer.x - rect.left}px`);
                        bg.style.setProperty('--y', `${y}px`);
                    }
                } else if (rect.top < window.innerHeight && rect.bottom > 0) {
                    const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
                    bg.style.setProperty('--y', `${progress * 100}%`);
                }
            });
        };
        const schedule = () => {
            if (pendingFrame === null) pendingFrame = requestAnimationFrame(update);
        };
        document.addEventListener('mousemove', e => {
            pointer = { x: e.clientX, y: e.clientY };
            schedule();
        }, { passive: true });
        window.addEventListener('scroll', () => {
            pointer = null;
            schedule();
        }, { passive: true });
    };

    initAnimatedBackgrounds();

    /* -----------------------------------------------
       MOBILE NAVIGATION DRAWER
    ----------------------------------------------- */
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            const icon = mobileMenuBtn.querySelector('i');
            icon.textContent = isOpen ? 'close' : 'menu';
            mobileMenuBtn.setAttribute('aria-expanded', isOpen);
        });

        // Close on link click
        navLinks.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                mobileMenuBtn.querySelector('i').textContent = 'menu';
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
            });
        });

        // Close on outside click
        document.addEventListener('click', e => {
            if (!navLinks.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                navLinks.classList.remove('active');
                mobileMenuBtn.querySelector('i').textContent = 'menu';
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }

    /* -----------------------------------------------
       SMOOTH SCROLL
    ----------------------------------------------- */
    let smoothScroll = null;
    const scrollMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncSmoothScrolling = () => {
        if (!window.Lenis || !window.gsap) return;
        if (scrollMotionPreference.matches) {
            if (smoothScroll) {
                gsap.ticker.remove(smoothScroll.tick);
                smoothScroll.destroy();
                smoothScroll = null;
                window.lenis = null;
            }
            return;
        }
        // Keep the intro's existing body scroll lock and initialize after it unlocks.
        if (document.body.classList.contains('intro-loading') || smoothScroll) return;
        smoothScroll = new Lenis({
            autoRaf: false,
            lerp: 0.1,
            smoothWheel: true,
            syncTouch: false,
            allowNestedScroll: true
        });
        window.lenis = smoothScroll;
        if (window.ScrollTrigger) smoothScroll.on('scroll', ScrollTrigger.update);
        // Share GSAP's clock rather than introducing another animation loop.
        smoothScroll.tick = time => smoothScroll?.raf(time * 1000);
        gsap.ticker.add(smoothScroll.tick);
        gsap.ticker.lagSmoothing(0);
    };
    const scrollLoaderObserver = new MutationObserver(() => {
        if (document.body.classList.contains('intro-loading')) return;
        scrollLoaderObserver.disconnect();
        syncSmoothScrolling();
    });
    scrollLoaderObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    scrollMotionPreference.addEventListener('change', syncSmoothScrolling);
    syncSmoothScrolling();

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                const navHeight = document.querySelector('.navbar')?.offsetHeight || 70;
                const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 12;
                if (smoothScroll) {
                    smoothScroll.scrollTo(top, {
                        onComplete: () => {
                            // Project content can mount while crossing the page and shift the target.
                            const correction = target.getBoundingClientRect().top -
                                (document.querySelector('.navbar')?.offsetHeight || 70) - 12;
                            if (Math.abs(correction) > 2) {
                                smoothScroll?.scrollTo(window.scrollY + correction, { duration: 0.35 });
                            }
                        }
                    });
                } else {
                    window.scrollTo({ top, behavior: scrollMotionPreference.matches ? 'instant' : 'smooth' });
                }
            }
        });
    });

    /* -----------------------------------------------
       SCROLL REVEAL — all screen sizes
    ----------------------------------------------- */
    const revealElements = () => {
        // Mark elements we want to reveal
        const selectors = [
            '.stat-card',
            '.project-card',
            '.timeline-item',
            '.edu-item',
            '.skill-category',
            '.about-card',
            '.resume-container',
            '.achievements-summary',
        ];

        document.querySelectorAll(selectors.join(',')).forEach(el => {
            el.classList.add('reveal');
        });

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -40px 0px',
        });

        document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
    };

    revealElements();

    /* -----------------------------------------------
       GSAP MASONRY GALLERY & LIGHTBOX
    ----------------------------------------------- */
    const lightbox = document.getElementById('gallery-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.querySelector('.lightbox-close');

    const openLightbox = (imgSrc, title) => {
        if (!lightbox || !lightboxImg) return;
        lightboxImg.src = imgSrc;
        lightboxCaption.textContent = title || '';
        lightbox.classList.add('active');
        lightbox.setAttribute('aria-hidden', 'false');
    };

    const closeLightbox = () => {
        if (!lightbox) return;
        lightbox.classList.remove('active');
        lightbox.setAttribute('aria-hidden', 'true');
    };

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox();
        });
    }
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightbox?.classList.contains('active')) {
            closeLightbox();
        }
    });

    window.openLightbox = openLightbox;

    document.addEventListener('click', (e) => {
        const item = e.target.closest('.project-thumb-item, .project-photo-item');
        if (item) {
            e.preventDefault();
            e.stopPropagation();
            const img = item.getAttribute('data-img');
            const title = item.getAttribute('data-title');
            openLightbox(img, title);
        }
    });

    const initMasonryGallery = () => {
        const containerRef = document.getElementById('masonry-list');
        if (!containerRef) return;

        const GALLERY_ITEMS = [
            { id: "29", img: "./images/bit-n-build-2026.webp", width: 1920, imageHeight: 2560, aspectRatio: 2560 / 1920, title: "Bit-N-Build — Domain Winners at Fr. CRCE", height: 520 },
            { id: "1", img: "./images/nishant_sih.jpg", width: 2400, imageHeight: 1696, aspectRatio: 1696 / 2400, title: "team4i — SIH 2025 Winners", height: 550 },
            { id: "2", img: "./images/14.jpg", width: 1350, imageHeight: 2400, aspectRatio: 2400 / 1350, title: "SIH 2025 — Winner Placard & Trophies", height: 420 },
            { id: "3", img: "./images/3.jpeg", width: 1240, imageHeight: 1490, aspectRatio: 1490 / 1240, title: "Code Odyssey 3.0 — 2nd Runner Up, ₹8,000", height: 600 },
            { id: "4", img: "./images/20.jpg", width: 1350, imageHeight: 2400, aspectRatio: 2400 / 1350, title: "Codeutsava 8.0 — NIT Raipur Winners ₹40,000", height: 480 },
            { id: "5", img: "./images/7.jpeg", width: 1599, imageHeight: 899, aspectRatio: 899 / 1599, title: "WEBATHON — Award Ceremony, Saboo Siddik", height: 520 },
            { id: "6", img: "./images/18.jpg", width: 703, imageHeight: 1280, aspectRatio: 1280 / 703, title: "Featured in Dainik Bhaskar, Nov 2024", height: 450 },
            { id: "7", img: "./images/1.jpeg", width: 1280, imageHeight: 1600, aspectRatio: 1600 / 1280, title: "Hackathon Hall — team4i Ready to Compete", height: 580 },
            { id: "8", img: "./images/24.jpg", width: 1800, imageHeight: 2400, aspectRatio: 2400 / 1800, title: "Sunhacks 2025 — First Prize ₹50,000", height: 400 },
            { id: "9", img: "./images/11.jpg", width: 2400, imageHeight: 1350, aspectRatio: 1350 / 2400, title: "Arriving at Ramaiah University for SIH 2025", height: 500 },
            { id: "10", img: "./images/16.jpg", width: 2400, imageHeight: 1350, aspectRatio: 1350 / 2400, title: "QUASAR 3.0 — 2nd Runner Up, ₹20,000", height: 460 },
            { id: "11", img: "./images/2.jpeg", width: 1599, imageHeight: 899, aspectRatio: 899 / 1599, title: "WEBATHON — Winners, Team4i, ₹15,000", height: 540 },
            { id: "12", img: "./images/22.jpg", width: 1600, imageHeight: 1204, aspectRatio: 1204 / 1600, title: "Code Odyssey 3.0 — Runner Up Cheque", height: 430 },
            { id: "13", img: "./images/9.jpeg", width: 1800, imageHeight: 2400, aspectRatio: 2400 / 1800, title: "WEBATHON — Solo Winner, ₹15,000", height: 510 },
            { id: "14", img: "./images/15.jpg", width: 1080, imageHeight: 710, aspectRatio: 710 / 1080, title: "On Stage — Certificate Handover", height: 470 },
            { id: "15", img: "./images/26.jpg", width: 2400, imageHeight: 1800, aspectRatio: 1800 / 2400, title: "Wadhwani Foundation — Participation Certs", height: 560 },
            { id: "16", img: "./images/10.jpg", width: 2400, imageHeight: 1350, aspectRatio: 1350 / 2400, title: "SIH 2025 — Team4i with Faculty & Mentors", height: 440 },
            { id: "17", img: "./images/112.jpg", width: 2400, imageHeight: 1807, aspectRatio: 1807 / 2400, title: "Prakalp-IKS — Trophy Receiving Ceremony", height: 490 },
            { id: "18", img: "./images/19.jpg", width: 1350, imageHeight: 2400, aspectRatio: 2400 / 1350, title: "Codeutsava 8.0 — Team4i Winners, ₹40,000", height: 530 },
            { id: "19", img: "./images/23.jpg", width: 2400, imageHeight: 1807, aspectRatio: 1807 / 2400, title: "Code Odyssey 3.0 — On Stage, KJ Somaiya", height: 410 },
            { id: "20", img: "./images/13.jpg", width: 1280, imageHeight: 720, aspectRatio: 720 / 1280, title: "SIH 2025 — Grand Finale Winners, ₹75,000", height: 480 },
            { id: "21", img: "./images/25.jpg", width: 1280, imageHeight: 720, aspectRatio: 720 / 1280, title: "Sunhacks 2025 — Outdoor Victory at Sandip", height: 450 },
            { id: "22", img: "./images/21.jpg", width: 1280, imageHeight: 720, aspectRatio: 720 / 1280, title: "Codeutsava 8.0 — Status 200 Winners", height: 450 },
            { id: "24", img: "./images/17.jpg", width: 2400, imageHeight: 1350, aspectRatio: 1350 / 2400, title: "SIH 2024 — Grand Finale, Team4i at Work", height: 520 },
            { id: "25", img: "./images/mentorconnect1.jpg", width: 1600, imageHeight: 900, aspectRatio: 900 / 1600, title: "MentorConnect — Live Faculty & Student Demo", height: 460 },
            { id: "26", img: "./images/mentorconnect2.jpg", width: 1600, imageHeight: 900, aspectRatio: 900 / 1600, title: "MentorConnect — Computer Lab Portal Demonstration", height: 460 },
            { id: "27", img: "./images/mentorconnect4.jpg", width: 2048, imageHeight: 1536, aspectRatio: 1536 / 2048, title: "MentorConnect — Department Mentoring Session at Fr. CRCE", height: 500 },
            { id: "28", img: "./images/100x.vc_pitching_with_shashank_randev.jpg", width: 1600, imageHeight: 900, aspectRatio: 900 / 1600, title: "Pitching to Shashank Randev — 100X.VC", height: 460 }
        ];

        const ease = 'power3.out';
        const duration = 0.6;
        // Reduced stagger so animation completes faster and doesn't block interaction
        const stagger = 0.03;
        const animateFrom = 'bottom';
        const scaleOnHover = true;
        const hoverScale = 0.95;
        // blurToFocus DISABLED — animating blur() on 22+ items simultaneously is
        // extremely GPU-expensive and causes the section-load lag. Fade + translate is smooth.
        const blurToFocus = false;

        const getColumns = () => {
            const queries = ['(min-width:1500px)', '(min-width:1000px)', '(min-width:600px)'];
            const values = [5, 4, 3];
            const idx = queries.findIndex(q => window.matchMedia(q).matches);
            return idx !== -1 ? values[idx] : 2;
        };

        const calculateGrid = (width, columns) => {
            if (!width) return { grid: [], maxContainerHeight: 0 };
            const colHeights = new Array(columns).fill(0);
            const columnWidth = width / columns;

            const grid = GALLERY_ITEMS.map(child => {
                const col = colHeights.indexOf(Math.min(...colHeights));
                const x = columnWidth * col;
                const height = child.aspectRatio
                    ? columnWidth * child.aspectRatio
                    : (child.height ? child.height / 2 : columnWidth * 0.75);
                const y = colHeights[col];

                colHeights[col] += height;

                return { ...child, x, y, w: columnWidth, h: height };
            });

            return { grid, maxContainerHeight: Math.max(...colHeights) };
        };

        const getInitialPosition = item => {
            let direction = animateFrom;

            switch (direction) {
                case 'top':
                    return { x: item.x, y: -200 };
                case 'bottom':
                    return { x: item.x, y: item.y + 80 };
                case 'left':
                    return { x: -200, y: item.y };
                case 'right':
                    return { x: window.innerWidth + 200, y: item.y };
                default:
                    return { x: item.x, y: item.y + 80 };
            }
        };

        let hasMounted = false;

        const renderGrid = () => {
            const width = containerRef.offsetWidth;
            const columns = getColumns();
            const { grid, maxContainerHeight } = calculateGrid(width, columns);

            containerRef.style.height = `${maxContainerHeight}px`;

            grid.forEach((item, index) => {
                let el = containerRef.querySelector(`[data-key="${item.id}"]`);
                if (!el) {
                    el = document.createElement('div');
                    el.className = 'item-wrapper cursor-target';
                    el.setAttribute('data-key', item.id);

                    const imgDiv = document.createElement('div');
                    imgDiv.className = 'item-img';

                    const imgEl = document.createElement('img');
                    // Dimensions come from the original files, so no eager decode or relayout is needed.
                    imgEl.loading = 'lazy';
                    imgEl.decoding = 'async';
                    imgEl.width = item.width;
                    imgEl.height = item.imageHeight;
                    imgEl.src = item.img;
                    imgEl.alt = item.title;
                    imgEl.style.width = '100%';
                    imgEl.style.height = '100%';
                    imgEl.style.objectFit = 'cover';
                    imgEl.style.display = 'block';
                    imgDiv.appendChild(imgEl);

                    const overlay = document.createElement('div');
                    overlay.className = 'item-caption-overlay';
                    overlay.innerHTML = `<span class="item-title">${item.title}</span>`;
                    imgDiv.appendChild(overlay);

                    el.appendChild(imgDiv);
                    containerRef.appendChild(el);

                    if (typeof initSingleCardEffect === 'function') {
                        initSingleCardEffect(el);
                    }

                    if (scaleOnHover) {
                        el.addEventListener('mouseenter', () => {
                            if (typeof gsap !== 'undefined') {
                                gsap.to(imgDiv, { scale: hoverScale, duration: 0.3, ease: 'power2.out', force3D: true });
                            } else {
                                imgDiv.style.transform = `scale(${hoverScale})`;
                            }
                        });
                        el.addEventListener('mouseleave', () => {
                            if (typeof gsap !== 'undefined') {
                                gsap.to(imgDiv, { scale: 1, duration: 0.3, ease: 'power2.out', force3D: true });
                            } else {
                                imgDiv.style.transform = `scale(1)`;
                            }
                        });
                    }

                    el.addEventListener('click', () => openLightbox(item.img, item.title));
                }

                const animationProps = {
                    x: item.x,
                    y: item.y,
                    width: item.w,
                    height: item.h,
                    force3D: true
                };

                if (typeof gsap !== 'undefined') {
                    if (!hasMounted) {
                        gsap.set(el, {
                            opacity: 1,
                            ...animationProps
                        });
                    } else {
                        gsap.to(el, {
                            ...animationProps,
                            duration: duration,
                            ease: ease,
                            overwrite: 'auto'
                        });
                    }
                } else {
                    el.style.opacity = '1';
                    el.style.width = `${item.w}px`;
                    el.style.height = `${item.h}px`;
                    el.style.transform = `translate(${item.x}px, ${item.y}px)`;
                }
            });

            hasMounted = true;
        };

        // Render grid immediately so gallery items exist in the DOM right away
        renderGrid();

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (hasMounted) renderGrid();
            }, 100);
        });
    };

    initMasonryGallery();

    /* -----------------------------------------------
       TARGET CURSOR (ReactBits)
    ----------------------------------------------- */
    const initTargetCursor = () => {
        if (!window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches || !window.gsap?.quickTo) return;

        // Add target class dynamically to links, buttons, cards, gallery items, cubes grid, and website preview container
        document.querySelectorAll('a, button, [role="button"], .project-card, .contact-link, .api-btn, .item-wrapper, .lightbox-close, #cubes-wrapper, .vibe-tab, .vibe-browser-body').forEach(el => {
            el.classList.add('cursor-target');
        });

        const cursor = document.querySelector('.target-cursor-wrapper');
        if (!cursor) return;

        const dot = cursor.querySelector('.target-cursor-dot');
        const corners = cursor.querySelectorAll('.target-cursor-corner');

        const targetSelector = '.cursor-target';
        const spinDuration = 2;
        const hoverDuration = 0.2;
        const parallaxOn = true;
        const cursorColor = '#ffffff';
        const cursorColorOnTarget = '#B497CF';

        const borderWidth = 3;
        const cornerSize = 12;

        let activeTarget = null;
        let currentLeaveHandler = null;
        let resumeTimeout = null;
        let targetCornerPositions = null;
        let activeStrength = { current: 0 };

        const getContainingBlock = element => {
            let node = element?.parentElement;
            while (node && node !== document.documentElement) {
                const style = getComputedStyle(node);
                if (
                    style.transform !== 'none' ||
                    style.perspective !== 'none' ||
                    style.filter !== 'none' ||
                    style.willChange.includes('transform') ||
                    style.willChange.includes('perspective') ||
                    style.willChange.includes('filter') ||
                    /paint|layout|strict|content/.test(style.contain)
                ) {
                    return node;
                }
                node = node.parentElement;
            }
            return null;
        };

        const getContainingBlockOffset = block => {
            if (!block) return { x: 0, y: 0 };
            const rect = block.getBoundingClientRect();
            return { x: rect.left + block.clientLeft, y: rect.top + block.clientTop };
        };

        let containingBlock = getContainingBlock(cursor);
        const getOffset = () => getContainingBlockOffset(containingBlock);

        const initialOffset = getOffset();
        gsap.set(cursor, {
            xPercent: -50,
            yPercent: -50,
            x: window.innerWidth / 2 - initialOffset.x,
            y: window.innerHeight / 2 - initialOffset.y
        });

        let spinTl = gsap.timeline({ repeat: -1 })
            .to(cursor, { rotation: '+=360', duration: spinDuration, ease: 'none' });

        const xTo = gsap.quickTo(cursor, "x", { duration: 0.15, ease: "power2.out" });
        const yTo = gsap.quickTo(cursor, "y", { duration: 0.15, ease: "power2.out" });

        // Cache offset — only update on resize, not on every mousemove
        let cachedOffset = getOffset();

        const moveCursor = (x, y) => {
            xTo(x - cachedOffset.x);
            yTo(y - cachedOffset.y);
        };

        window.addEventListener('pointermove', e => {
            if (e.pointerType === 'touch') return;
            moveCursor(e.clientX, e.clientY);
            document.body.classList.add('target-cursor-active');
        }, { passive: true });
        document.addEventListener('pointerout', e => {
            if (!e.relatedTarget) document.body.classList.remove('target-cursor-active');
        }, { passive: true });

        // Pre-build quickSetters for each corner so tickerFn is allocation-free
        const cornersArr = Array.from(corners);
        const cornerXSetters = cornersArr.map(c => gsap.quickSetter(c, 'x', 'px'));
        const cornerYSetters = cornersArr.map(c => gsap.quickSetter(c, 'y', 'px'));

        const tickerFn = () => {
            if (!targetCornerPositions || !cursor || !cornersArr.length) return;
            const strength = activeStrength.current;
            if (strength === 0) return;

            const cursorX = gsap.getProperty(cursor, 'x');
            const cursorY = gsap.getProperty(cursor, 'y');

            cornersArr.forEach((corner, i) => {
                const currentX = gsap.getProperty(corner, 'x');
                const currentY = gsap.getProperty(corner, 'y');

                const targetX = targetCornerPositions[i].x - cursorX;
                const targetY = targetCornerPositions[i].y - cursorY;

                const finalX = currentX + (targetX - currentX) * strength;
                const finalY = currentY + (targetY - currentY) * strength;

                // Use quickSetters — zero allocations, no new tweens spawned per frame
                cornerXSetters[i](finalX);
                cornerYSetters[i](finalY);
            });
        };

        let scrollTicking = false;
        window.addEventListener('scroll', () => {
            if (!activeTarget || scrollTicking) return;
            scrollTicking = true;
            requestAnimationFrame(() => {
                if (activeTarget) {
                    const { x: offsetX, y: offsetY } = getOffset();
                    const mouseX = gsap.getProperty(cursor, 'x') + offsetX;
                    const mouseY = gsap.getProperty(cursor, 'y') + offsetY;
                    const elementUnderMouse = document.elementFromPoint(mouseX, mouseY);
                    const isStillOverTarget =
                        elementUnderMouse &&
                        (elementUnderMouse === activeTarget || elementUnderMouse.closest(targetSelector) === activeTarget || elementUnderMouse.closest('a, button') === activeTarget);
                    if (!isStillOverTarget && currentLeaveHandler) {
                        currentLeaveHandler();
                    }
                }
                scrollTicking = false;
            });
        }, { passive: true });

        window.addEventListener('mousedown', () => {
            if (dot) gsap.to(dot, { scale: 0.7, duration: 0.3 });
            gsap.to(cursor, { scale: 0.9, duration: 0.2 });
        });

        window.addEventListener('mouseup', () => {
            if (dot) gsap.to(dot, { scale: 1, duration: 0.3 });
            gsap.to(cursor, { scale: 1, duration: 0.2 });
        });

        const enterHandler = e => {
            const directTarget = e.target;
            const allTargets = [];
            let current = directTarget;
            while (current && current !== document.body) {
                if (current.matches(targetSelector) || current.matches('a, button, [role="button"]')) {
                    if (!current.classList.contains('folder-stage') && !current.classList.contains('folder-item')) {
                        allTargets.push(current);
                    }
                }
                current = current.parentElement;
            }
            const target = allTargets[0] || null;
            if (!target || !cursor || !corners.length) return;
            if (activeTarget === target) return;

            if (activeTarget && currentLeaveHandler) {
                currentLeaveHandler();
            }
            if (resumeTimeout) {
                clearTimeout(resumeTimeout);
                resumeTimeout = null;
            }

            activeTarget = target;
            const cornersArr = Array.from(corners);
            cornersArr.forEach(corner => gsap.killTweensOf(corner, 'x,y'));

            gsap.killTweensOf(cursor, 'rotation');
            if (spinTl) spinTl.pause();
            gsap.set(cursor, { rotation: 0 });

            if (dot) dot.classList.add('cursor-dot--expanded');
            const targetDotColor = '#ffffff';
            if (cursorColorOnTarget) {
                gsap.to(cornersArr, {
                    borderColor: '#ffffff',
                    duration: 0.15,
                    ease: 'power2.out'
                });
                if (dot) {
                    gsap.to(dot, {
                        backgroundColor: targetDotColor,
                        duration: 0.15,
                        ease: 'power2.out'
                    });
                }
            }

            const rect = target.getBoundingClientRect();
            const { x: offsetX, y: offsetY } = getOffset();
            const cursorX = gsap.getProperty(cursor, 'x');
            const cursorY = gsap.getProperty(cursor, 'y');

            targetCornerPositions = [
                { x: rect.left - borderWidth - offsetX, y: rect.top - borderWidth - offsetY },
                { x: rect.right + borderWidth - cornerSize - offsetX, y: rect.top - borderWidth - offsetY },
                { x: rect.right + borderWidth - cornerSize - offsetX, y: rect.bottom + borderWidth - cornerSize - offsetY },
                { x: rect.left - borderWidth - offsetX, y: rect.bottom + borderWidth - cornerSize - offsetY }
            ];

            gsap.ticker.add(tickerFn);

            gsap.to(activeStrength, {
                current: 1,
                duration: hoverDuration,
                ease: 'power2.out'
            });

            cornersArr.forEach((corner, i) => {
                gsap.to(corner, {
                    x: targetCornerPositions[i].x - cursorX,
                    y: targetCornerPositions[i].y - cursorY,
                    duration: 0.2,
                    ease: 'power2.out'
                });
            });

            const leaveHandler = () => {
                gsap.ticker.remove(tickerFn);
                targetCornerPositions = null;
                gsap.set(activeStrength, { current: 0, overwrite: true });
                activeTarget = null;
                if (dot) dot.classList.remove('cursor-dot--expanded');

                if (cursorColorOnTarget && corners.length) {
                    gsap.to(cornersArr, {
                        borderColor: cursorColor,
                        duration: 0.15,
                        ease: 'power2.out'
                    });
                    if (dot) {
                        gsap.to(dot, {
                            backgroundColor: '#ffffff',
                            duration: 0.15,
                            ease: 'power2.out'
                        });
                    }
                }

                if (corners.length) {
                    gsap.killTweensOf(cornersArr, 'x,y');
                    const positions = [
                        { x: -cornerSize * 1.5, y: -cornerSize * 1.5 },
                        { x: cornerSize * 0.5, y: -cornerSize * 1.5 },
                        { x: cornerSize * 0.5, y: cornerSize * 0.5 },
                        { x: -cornerSize * 1.5, y: cornerSize * 0.5 }
                    ];
                    const tl = gsap.timeline();
                    cornersArr.forEach((corner, index) => {
                        tl.to(corner, {
                            x: positions[index].x,
                            y: positions[index].y,
                            duration: 0.3,
                            ease: 'power3.out'
                        }, 0);
                    });
                }

                resumeTimeout = setTimeout(() => {
                    if (!activeTarget && cursor && spinTl) {
                        const currentRotation = gsap.getProperty(cursor, 'rotation');
                        const normalizedRotation = currentRotation % 360;
                        spinTl.kill();
                        spinTl = gsap.timeline({ repeat: -1 })
                            .to(cursor, { rotation: '+=360', duration: spinDuration, ease: 'none' });
                        gsap.to(cursor, {
                            rotation: normalizedRotation + 360,
                            duration: spinDuration * (1 - normalizedRotation / 360),
                            ease: 'none',
                            onComplete: () => {
                                spinTl.restart();
                            }
                        });
                    }
                    resumeTimeout = null;
                }, 50);

                target.removeEventListener('mouseleave', leaveHandler);
            };

            currentLeaveHandler = leaveHandler;
            target.addEventListener('mouseleave', leaveHandler);
        };

        window.addEventListener('mouseover', enterHandler, { passive: true });
        window.addEventListener('resize', () => {
            containingBlock = getContainingBlock(cursor);
            cachedOffset = getOffset();
        });
    };

    initTargetCursor();

    /* -----------------------------------------------
       3D CUBES TECH STACK GRID (ReactBits)
    ----------------------------------------------- */
    const initCubes = () => {
        const scene = document.getElementById('cubes-scene');
        if (!scene) return;
        const wrapper = document.getElementById('cubes-wrapper') || scene;

        const TECH_ITEMS = [
            { slug: 'python', name: 'Python', category: 'language' },
            { slug: 'dart', name: 'Dart', category: 'language' },
            { slug: 'c', name: 'C', category: 'language' },
            { slug: 'javascript', name: 'JavaScript', category: 'language' },
            { slug: 'gnubash', name: 'Bash', category: 'language' },
            { slug: 'django', name: 'Django', category: 'backend' },
            { slug: 'postman', name: 'Django REST (API)', category: 'backend' },
            { slug: 'celery', name: 'Celery', category: 'backend' },
            { slug: 'springboot', name: 'Spring Boot', category: 'backend' },
            { slug: 'jsonwebtokens', name: 'JWT', category: 'backend' },
            { slug: 'json', name: 'JSON', category: 'backend' },
            { slug: 'flutter', name: 'Flutter', category: 'frontend' },
            { slug: 'html5', name: 'HTML5', category: 'frontend' },
            { slug: 'css3', name: 'CSS3', category: 'frontend' },
            { slug: 'firebase', name: 'Firebase', category: 'frontend' },
            { slug: 'postgresql', name: 'PostgreSQL', category: 'database' },
            { slug: 'mysql', name: 'MySQL', category: 'database' },
            { slug: 'redis', name: 'Redis', category: 'database' },
            { slug: 'docker', name: 'Docker', category: 'tools' },
            { slug: 'cloudflare', name: 'Cloudflare R2', category: 'tools' },
            { slug: 'opencv', name: 'OpenCV', category: 'tools' },
            { slug: 'numpy', name: 'NumPy', category: 'tools' },
            { slug: 'pandas', name: 'Pandas', category: 'tools' },
            { slug: 'letsencrypt', name: 'Cryptography', category: 'tools' },
            { slug: 'microsoftexcel', name: 'Excel Sheets', category: 'tools', iconUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ffffff"><path d="M21.17 3.25A.83.83 0 0 1 22 4.08v15.84a.83.83 0 0 1-.83.83H7.83a.83.83 0 0 1-.83-.83V17H2.83A.83.83 0 0 1 2 16.17V7.83A.83.83 0 0 1 2.83 7H7V4.08a.83.83 0 0 1 .83-.83h13.34zm-8.67 5.5l-1.9 3.25 1.9 3.25h-1.8l-1.1-2.05-1.1 2.05H6.7l1.9-3.25L6.7 8.75h1.8l1.1 2.05 1.1-2.05h1.8zM20.5 4.75H8.5v14.5h12v-14.5z"/></svg>' },
            { slug: 'githubcopilot', name: 'GitHub Copilot', category: 'tools' },
            { slug: 'ollama', name: 'Ollama', category: 'tools' },
            { slug: 'git', name: 'Git', category: 'tools' },
            { slug: 'github', name: 'GitHub', category: 'tools' },
            { slug: 'linux', name: 'Linux', category: 'tools' },
        ];

        const CATEGORY_COLORS = {
            language: { border: '#a78bfa', ripple: '#c4b5fd', face: '#2b2244' },
            backend: { border: '#c084fc', ripple: '#e879f9', face: '#362146' },
            frontend: { border: '#818cf8', ripple: '#a5b4fc', face: '#212646' },
            database: { border: '#f472b6', ripple: '#fbcfe8', face: '#3c2132' },
            tools: { border: '#38bdf8', ripple: '#7dd3fc', face: '#1e2c3a' },
            filler: { border: '#3b334a', ripple: '#a78bfa', face: '#1c1827' },
        };

        const gridCols = 6;
        const gridRows = 5;
        const maxAngle = 45;
        const radius = 3;
        const enterDur = 0.3;
        const leaveDur = 0.6;
        const easing = 'power3.out';
        const autoAnimate = true;
        const rippleOnClick = true;
        const rippleSpeed = 1.5;

        scene.style.gridTemplateColumns = `repeat(${gridCols}, 1fr)`;
        scene.style.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
        scene.innerHTML = '';

        for (let i = 0; i < gridCols * gridRows; i++) {
            const tech = TECH_ITEMS[i] || { slug: '', name: '', category: 'filler' };
            const colors = CATEGORY_COLORS[tech.category] || CATEGORY_COLORS.filler;
            const r = Math.floor(i / gridCols);
            const c = i % gridCols;
            const cube = document.createElement('div');
            cube.className = 'cube';
            cube.dataset.row = r;
            cube.dataset.col = c;
            cube.dataset.tech = tech.name;
            cube.dataset.category = tech.category;
            ['top', 'bottom', 'left', 'right', 'front', 'back'].forEach(face => {
                const faceDiv = document.createElement('div');
                faceDiv.className = `cube-face cube-face--${face}`;
                faceDiv.style.background = colors.face;
                faceDiv.dataset.bg = colors.face;
                faceDiv.style.border = `1.5px solid ${colors.border}`;

                // Create and append the GPU ripple overlay
                const rippleOverlay = document.createElement('div');
                rippleOverlay.className = 'cube-ripple-overlay';
                faceDiv.appendChild(rippleOverlay);

                const img = document.createElement('img');
                img.className = 'cube-icon';
                const origSrc = tech.iconUrl ? tech.iconUrl : (tech.slug ? `./icons/${tech.slug}.svg` : '');
                img.dataset.origSrc = origSrc;
                img.onerror = () => {
                    img.style.display = 'none';
                    if (!faceDiv.querySelector('.cube-label-fallback')) {
                        const fallbackText = document.createElement('span');
                        fallbackText.className = 'cube-label-fallback';
                        fallbackText.textContent = tech.name || tech.slug;
                        faceDiv.appendChild(fallbackText);
                    }
                };
                if (origSrc) { img.src = origSrc; img.style.opacity = '0.85'; } else { img.style.opacity = '0'; }
                faceDiv.appendChild(img);

                const rippleImg = document.createElement('div');
                rippleImg.className = 'ripple-icon';
                faceDiv.appendChild(rippleImg);

                cube.appendChild(faceDiv);
            });
            scene.appendChild(cube);
        }

        let raf = null;
        let idleTimer = null;
        let userActive = false;
        let pointerOverGrid = false;
        const pauseAutoMoving = () => {
            userActive = true;
            if (idleTimer) clearTimeout(idleTimer);
            idleTimer = setTimeout(() => { userActive = false; }, 3000);
        };
        let cubes = [];
        const initCubeReferences = () => {
            cubes = Array.from(scene.querySelectorAll('.cube')).map(cube => ({
                el: cube,
                row: +cube.dataset.row,
                col: +cube.dataset.col,
                targetX: 0,
                targetY: 0,
                currX: 0,
                currY: 0,
                faces: Array.from(cube.querySelectorAll('.cube-face')),
                icons: Array.from(cube.querySelectorAll('.cube-icon')),
                rippleIcons: Array.from(cube.querySelectorAll('.ripple-icon')),
                overlays: Array.from(cube.querySelectorAll('.cube-ripple-overlay'))
            }));
        };
        initCubeReferences();

        let simPos = { x: 0.5, y: 0.5 };
        let simTarget = { x: 0.5, y: 0.5 };
        let simRAF = null;

        const tiltAt = (rowCenter, colCenter) => {
            cubes.forEach(c => {
                const dist = Math.hypot(c.row - rowCenter, c.col - colCenter);
                if (dist <= radius) {
                    // Cosine smoothstep curve for silky organic falloff
                    const pct = (1 + Math.cos((dist / radius) * Math.PI)) / 2;
                    const angle = pct * maxAngle;
                    c.targetX = -angle;
                    c.targetY = angle;
                } else {
                    c.targetX = 0;
                    c.targetY = 0;
                }
            });
        };

        const resetAll = () => {
            cubes.forEach(c => {
                c.targetX = 0;
                c.targetY = 0;
            });
        };

        const marquee = document.getElementById('skills-marquee');
        let allMarqueeItems = [];
        let techToMarqueeItems = {};
        let oneSetWidth = 0;

        let cachedContainerWidth = 0;
        const cacheItemPositions = () => {
            if (!marquee) return;
            cachedContainerWidth = marquee.clientWidth;
            const items = Array.from(marquee.querySelectorAll('.marquee-item'));
            if (items.length === 0) return;

            allMarqueeItems = items.map(el => ({
                el,
                tech: el.dataset.tech,
                left: el.offsetLeft,
                width: el.offsetWidth
            }));

            const setSize = items.length / 3;
            if (setSize > 0 && items[setSize]) {
                oneSetWidth = items[setSize].offsetLeft - items[0].offsetLeft;
            }
        };

        const updateLayout = () => {
            if (!marquee || !allMarqueeItems.length) return;
            const containerWidth = cachedContainerWidth || marquee.clientWidth;
            const scrollLeft = marquee.scrollLeft;
            const containerCenterX = scrollLeft + containerWidth / 2;
            let closestEl = null;
            let minDistance = Infinity;

            allMarqueeItems.forEach(item => {
                const dx = (item.left + item.width / 2) - containerCenterX;
                const dist = Math.abs(dx);
                item.el.style.opacity = Math.max(0.35, 1 - dist / (containerWidth * 0.4));
                if (dist < minDistance) {
                    minDistance = dist;
                    closestEl = item.el;
                }
            });

            allMarqueeItems.forEach(item => {
                if (item.el === closestEl) {
                    item.el.classList.add('active-highlight');
                } else {
                    item.el.classList.remove('active-highlight');
                }
            });

            // Two-way binding: Tilt cubes toward the manually active marquee technology
            if (userActive && closestEl) {
                const techName = closestEl.dataset.tech;
                const idx = TECH_ITEMS.findIndex(t => t.name === techName);
                if (idx !== -1) {
                    const r = Math.floor(idx / gridCols) + 0.5;
                    const c = (idx % gridCols) + 0.5;
                    
                    // Only tilt toward the marquee if the pointer is NOT hovering directly over the grid
                    if (!pointerOverGrid) {
                        tiltAt(r, c);
                    }

                    // Sync simulation state so it resumes from this manually selected tech item
                    simIndex = idx;
                    simTarget = { x: c, y: r };
                    simPos = { x: c, y: r };
                }
            }
        };

        if (marquee) {
            marquee.innerHTML = '';
            const track = document.createElement('div');
            track.className = 'marquee-track';

            const techsWithSlug = TECH_ITEMS.filter(t => t.slug && t.name);

            [0, 1, 2].forEach(copyIdx => {
                techsWithSlug.forEach(tech => {
                    const item = document.createElement('div');
                    item.className = 'marquee-item';
                    item.dataset.tech = tech.name;
                    item.dataset.copy = copyIdx;
                    item.textContent = tech.name;

                    const tl = document.createElement('div'); tl.className = 'target-corner corner-tl'; item.appendChild(tl);
                    const tr = document.createElement('div'); tr.className = 'target-corner corner-tr'; item.appendChild(tr);
                    const br = document.createElement('div'); br.className = 'target-corner corner-br'; item.appendChild(br);
                    const bl = document.createElement('div'); bl.className = 'target-corner corner-bl'; item.appendChild(bl);

                    item.addEventListener('click', () => {
                        pauseAutoMoving();
                        const idx = TECH_ITEMS.findIndex(t => t.name === tech.name);
                        if (idx !== -1) triggerRippleAt(Math.floor(idx / gridCols), idx % gridCols);
                    });
                    track.appendChild(item);
                });
            });

            marquee.appendChild(track);

            requestAnimationFrame(() => {
                cacheItemPositions();
                if (oneSetWidth > 0) {
                    marquee.scrollLeft = oneSetWidth;
                }

                techToMarqueeItems = {};
                allMarqueeItems.forEach(item => {
                    if (!techToMarqueeItems[item.tech]) techToMarqueeItems[item.tech] = [];
                    techToMarqueeItems[item.tech].push(item);
                });
                updateLayout();

                // Recalculate once web fonts are fully loaded to prevent layout metric errors
                if (document.fonts) {
                    document.fonts.ready.then(() => {
                        cacheItemPositions();
                        if (oneSetWidth > 0) {
                            marquee.scrollLeft = oneSetWidth;
                        }
                        updateLayout();
                    });
                }
            });

            window.addEventListener('resize', () => {
                cacheItemPositions();
                updateLayout();
            });
            marquee.addEventListener('scroll', () => {
                pauseAutoMoving();
                updateLayout();
            }, { passive: true });
            marquee.addEventListener('touchstart', pauseAutoMoving, { passive: true });
            marquee.addEventListener('pointerdown', pauseAutoMoving, { passive: true });
        }

        let lastTargetTech = null;
        let scrollTween = null;
        let scrollObj = { value: 0 };
        const scrollMarqueeTo = (rowHit, colHit) => {
            if (!marquee) return;
            const idx = Math.floor(rowHit) * gridCols + Math.floor(colHit);
            const tech = TECH_ITEMS[Math.min(idx, TECH_ITEMS.length - 1)];
            if (!tech || !tech.slug || !tech.name || lastTargetTech === tech.name) return;
            lastTargetTech = tech.name;

            const allCopies = techToMarqueeItems[tech.name] || [];
            if (allCopies.length === 0) return;
            const containerWidth = cachedContainerWidth || marquee.clientWidth;
            const currentCenter = marquee.scrollLeft + containerWidth / 2;
            let bestItem = allCopies[0];
            let bestDist = Infinity;
            allCopies.forEach(item => {
                const itemCenter = item.left + item.width / 2;
                const d = Math.abs(itemCenter - currentCenter);
                if (d < bestDist) { bestDist = d; bestItem = item; }
            });
            const targetScroll = bestItem.left + bestItem.width / 2 - containerWidth / 2;

            scrollObj.value = marquee.scrollLeft;
            if (scrollTween) scrollTween.kill();
            scrollTween = gsap.to(scrollObj, {
                value: targetScroll,
                duration: 0.4,
                ease: 'power2.out',
                onUpdate: () => {
                    let val = scrollObj.value;
                    if (oneSetWidth > 0) {
                        if (val < oneSetWidth * 0.5) {
                            val += oneSetWidth;
                            scrollObj.value += oneSetWidth;
                        } else if (val > oneSetWidth * 2.5) {
                            val -= oneSetWidth;
                            scrollObj.value -= oneSetWidth;
                        }
                    }
                    marquee.scrollLeft = val;
                    updateLayout();
                }
            });
        };

        const onPointerMove = e => {
            pauseAutoMoving();
            
            // 1. Smooth Tilt Math (Stable bounding rect)
            const rect = wrapper.getBoundingClientRect();
            const colCenter = (e.clientX - rect.left) / (rect.width / gridCols);
            const rowCenter = (e.clientY - rect.top) / (rect.height / gridRows);
            if (raf) cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => tiltAt(rowCenter, colCenter));

            // 2. Accurate Tech Highlight (Exact DOM target)
            const cubeEl = e.target.closest('.cube');
            if (cubeEl) {
                const r = +cubeEl.dataset.row;
                const c = +cubeEl.dataset.col;
                scrollMarqueeTo(r, c);
            }
        };

        const onTouchMove = e => {
            e.preventDefault();
            pauseAutoMoving();
            const rect = wrapper.getBoundingClientRect();
            const colCenter = (e.touches[0].clientX - rect.left) / (rect.width / gridCols);
            const rowCenter = (e.touches[0].clientY - rect.top) / (rect.height / gridRows);
            if (raf) cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => tiltAt(rowCenter, colCenter));
        };

        let activeRippleTimeline = null;

        const triggerRippleAt = (rowHit, colHit) => {
            const idx = rowHit * gridCols + colHit;
            const clickedTech = TECH_ITEMS[idx];
            if (!clickedTech) return;
            if (marquee && clickedTech.slug) {
                scrollMarqueeTo(rowHit, colHit);
            }

            // Tactile scale pop on the clicked cube
            if (cubes[idx]) {
                gsap.to(cubes[idx].el, { scale: 1.12, duration: 0.15, yoyo: true, repeat: 1, ease: 'power2.out', overwrite: 'auto' });
            }

            const rippleColor = CATEGORY_COLORS[clickedTech.category]?.ripple || '#ffffff';
            const clickedIconUrl = clickedTech.slug ? `./icons/${clickedTech.slug}.svg` : (clickedTech.iconUrl || '');

            scene.style.setProperty('--ripple-color', rippleColor);
            if (clickedIconUrl) {
                scene.style.setProperty('--ripple-icon-url', `url("${clickedIconUrl}")`);
            }

            // Cleanly kill previous ripple animations and reset all cubes immediately
            if (activeRippleTimeline) {
                activeRippleTimeline.kill();
            }
            cubes.forEach(c => {
                gsap.killTweensOf(c.overlays);
                gsap.killTweensOf(c.icons);
                gsap.killTweensOf(c.rippleIcons);
                gsap.set(c.overlays, { opacity: 0 });
                c.icons.forEach(icon => {
                    gsap.set(icon, { opacity: icon.dataset.origSrc ? 0.85 : 0 });
                });
                gsap.set(c.rippleIcons, { opacity: 0 });
            });

            const rings = {};
            cubes.forEach(c => {
                const ring = Math.round(Math.hypot(c.row - rowHit, c.col - colHit));
                if (!rings[ring]) rings[ring] = [];
                rings[ring].push(c);
            });

            const isMobile = window.innerWidth <= 768;
            const speed = isMobile ? 1.6 : 1.0;

            activeRippleTimeline = gsap.timeline();

            Object.keys(rings).map(Number).sort((a, b) => a - b).forEach(ring => {
                const delay = ring * (0.08 / speed);
                const overlays = rings[ring].flatMap(c => c.overlays);
                const origIcons = rings[ring].flatMap(c => c.icons);
                const rippleIcons = rings[ring].flatMap(c => c.rippleIcons);

                const fadeInDur = 0.35 / speed;
                const holdDur = 0.25 / speed;
                const fadeOutDur = 0.45 / speed;

                // Wave start: animate overlay opacity + cross-fade icon
                activeRippleTimeline.to(overlays, {
                    opacity: 1,
                    duration: fadeInDur,
                    ease: 'power2.out'
                }, delay);

                if (clickedIconUrl) {
                    activeRippleTimeline.to(origIcons, { opacity: 0, duration: fadeInDur, ease: 'power2.out' }, delay);
                    activeRippleTimeline.to(rippleIcons, { opacity: 0.9, duration: fadeInDur, ease: 'power2.out' }, delay);
                }

                // Wave end: restore overlay opacity to 0 + cross-fade back to original tech icons
                const fadeOutTime = delay + fadeInDur + holdDur;
                activeRippleTimeline.to(overlays, {
                    opacity: 0,
                    duration: fadeOutDur,
                    ease: 'power2.out'
                }, fadeOutTime);

                if (clickedIconUrl) {
                    origIcons.forEach(icon => {
                        const targetOpacity = icon.dataset.origSrc ? 0.85 : 0;
                        activeRippleTimeline.to(icon, { opacity: targetOpacity, duration: fadeOutDur, ease: 'power2.out' }, fadeOutTime);
                    });
                    activeRippleTimeline.to(rippleIcons, { opacity: 0, duration: fadeOutDur, ease: 'power2.out' }, fadeOutTime);
                }
            });
        };

        const onClick = e => {
            pauseAutoMoving();
            if (!rippleOnClick) return;
            const cubeEl = e.target.closest('.cube');
            if (cubeEl) {
                const idx = cubes.findIndex(c => c.el === cubeEl);
                if (idx !== -1) {
                    const rowHit = Math.floor(idx / gridCols);
                    const colHit = idx % gridCols;
                    triggerRippleAt(rowHit, colHit);
                }
            }
        };

        const cursorDot = document.querySelector('.target-cursor-dot');

        wrapper.addEventListener('pointermove', e => {
            pointerOverGrid = true;
            onPointerMove(e);
        });
        wrapper.addEventListener('pointerenter', () => {
            pointerOverGrid = true;
            if (cursorDot) cursorDot.classList.add('cursor-dot--expanded');
        });
        wrapper.addEventListener('pointerleave', () => {
            pointerOverGrid = false;
            resetAll();
            if (cursorDot) cursorDot.classList.remove('cursor-dot--expanded');
        });
        wrapper.addEventListener('click', onClick);
        wrapper.addEventListener('touchmove', e => {
            pointerOverGrid = true;
            onTouchMove(e);
        }, { passive: false });
        wrapper.addEventListener('touchstart', () => {
            pointerOverGrid = true;
            pauseAutoMoving();
        }, { passive: true });
        wrapper.addEventListener('touchend', () => {
            pointerOverGrid = false;
            resetAll();
        }, { passive: true });

        const simSpeed = 0.025;
        const totalCubes = gridCols * gridRows;
        let simIndex = 0;
        const getSimTarget = (idx) => ({
            x: (idx % gridCols) + 0.5,
            y: (Math.floor(idx / gridCols)) + 0.5
        });
        simTarget = getSimTarget(0);

        const lerpFactor = 0.14;
        const loop = () => {
            if (!userActive) {
                simPos.x += (simTarget.x - simPos.x) * simSpeed;
                simPos.y += (simTarget.y - simPos.y) * simSpeed;
                tiltAt(simPos.y, simPos.x);
                if (Math.hypot(simPos.x - simTarget.x, simPos.y - simTarget.y) < 0.12) {
                    simIndex = (simIndex + 1) % totalCubes;
                    simTarget = getSimTarget(simIndex);
                    scrollMarqueeTo(simTarget.y, simTarget.x);
                }
            }

            // Continuous silky smooth per-frame lerp dampening for all cubes
            cubes.forEach(c => {
                c.currX += (c.targetX - c.currX) * lerpFactor;
                c.currY += (c.targetY - c.currY) * lerpFactor;
                c.el.style.transform = `rotateX(${c.currX}deg) rotateY(${c.currY}deg)`;
            });

            simRAF = requestAnimationFrame(loop);
        };

        const skillsSection = document.getElementById('skills') || scene;
        const observer = new IntersectionObserver(entries => {
            const isVisible = entries[0].isIntersecting;
            if (isVisible && !simRAF) {
                simRAF = requestAnimationFrame(loop);
            } else if (!isVisible && simRAF) {
                cancelAnimationFrame(simRAF);
                simRAF = null;
            }
        }, { threshold: 0.05 });
        observer.observe(skillsSection);

    };

    initCubes();

    // Vibe Coding Labs Controller
    const initVibeLabs = () => {
        const section = document.getElementById('vibe-labs');
        if (!section) return;

        const tabs = section.querySelectorAll('.vibe-tab');
        const loader = section.querySelector('.vibe-loader');
        const browser = section.querySelector('.vibe-browser');
        const urlText = section.querySelector('#vibe-browser-url');
        const linkBtn = section.querySelector('#vibe-browser-link');
        const descTitle = section.querySelector('#vibe-desc-title');
        const descText = section.querySelector('#vibe-desc-text');
        const browserBody = section.querySelector('.vibe-browser-body');
        const iframeOverlay = section.querySelector('.vibe-iframe-overlay');
        const originalIframe = section.querySelector('#vibe-iframe');

        const tabsColumn = section.querySelector('.vibe-tabs-column');
        const browserColumn = section.querySelector('.vibe-browser-column');

        let firstLoadTriggered = false;
        const iframePool = {};
        let currentIframe = null;

        // Extract template and remove original to avoid duplicate IDs
        const iframeTemplate = originalIframe.cloneNode(true);
        iframeTemplate.removeAttribute('id');
        originalIframe.remove();

        const preloadNextIframe = () => {
            const activeTab = section.querySelector('.vibe-tab.active');
            if (!activeTab) return;
            const tabsArray = Array.from(tabs);
            const activeIdx = tabsArray.indexOf(activeTab);
            if (activeIdx !== -1 && activeIdx < tabsArray.length - 1) {
                const nextTab = tabsArray[activeIdx + 1];
                const nextUrl = nextTab.dataset.url;
                if (!iframePool[nextUrl]) {
                    getOrCreateIframe(nextUrl);
                }
            }
        };

        const getOrCreateIframe = (url) => {
            if (iframePool[url]) return iframePool[url];
            const newIframe = iframeTemplate.cloneNode(true);
            newIframe.src = url;
            newIframe.classList.add('vibe-iframe-instance');
            newIframe.addEventListener('load', () => {
                newIframe.classList.add('loaded');
                if (currentIframe === newIframe) {
                    loader.style.opacity = '0';
                    loader.style.pointerEvents = 'none';
                    preloadNextIframe();
                }
            });
            setTimeout(() => {
                if (currentIframe === newIframe) {
                    loader.style.opacity = '0';
                    loader.style.pointerEvents = 'none';
                }
            }, 2500);
            browserBody.insertBefore(newIframe, iframeOverlay);
            iframePool[url] = newIframe;
            return newIframe;
        };

        const updateIframeScale = () => {
            const H = browserBody.clientHeight;
            const W = browserBody.clientWidth;
            if (!H || !W) return;

            const isMobileScreen = window.innerWidth <= 900;
            const wrapperWidth = W;
            const virtualWidth = 1280; // Standard desktop virtual resolution
            const virtualHeight = 800; // 16:10 aspect ratio height
            const scale = wrapperWidth / virtualWidth;

            Object.values(iframePool).forEach(iframe => {
                iframe.style.width = `${virtualWidth}px`;
                iframe.style.height = `${virtualHeight}px`;
                iframe.style.transform = `translate3d(0,0,0) scale(${scale})`;
                iframe.style.transformOrigin = 'top left';
            });

            // Dynamically scale the left-sidebar maxHeight to match the right column's height
            if (isMobileScreen) {
                tabsColumn.style.maxHeight = 'none';
            } else {
                const rightHeight = browserColumn.clientHeight;
                if (rightHeight > 0) {
                    tabsColumn.style.maxHeight = `${rightHeight}px`;
                }
            }
        };

        const switchProject = (tab) => {
            const url = tab.dataset.url;
            const title = tab.dataset.title;
            const desc = tab.dataset.desc;

            // Remove active class from all tabs, add to clicked
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Highlight browser mockup border temporarily
            browser.classList.add('active-highlight-browser');
            setTimeout(() => browser.classList.remove('active-highlight-browser'), 1000);

            if (currentIframe) currentIframe.classList.remove('active-iframe');
            currentIframe = getOrCreateIframe(url);
            currentIframe.classList.add('active-iframe');

            if (!currentIframe.classList.contains('loaded')) {
                loader.style.opacity = '1';
                loader.style.pointerEvents = 'auto';
            } else {
                loader.style.opacity = '0';
                loader.style.pointerEvents = 'none';
                preloadNextIframe();
            }

            urlText.textContent = url;
            linkBtn.href = url;
            descTitle.textContent = title;
            descText.textContent = desc;

            requestAnimationFrame(updateIframeScale);
        };

        // Tab click listeners
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                if (tab.classList.contains('active') && firstLoadTriggered) return;
                firstLoadTriggered = true;
                switchProject(tab);
                // Reset interaction state when switching projects
                browser.classList.remove('interacting');
            });
        });

        // Click to interact overlays, mouseleave to reset target cursor
        if (iframeOverlay) {
            iframeOverlay.addEventListener('click', () => {
                browser.classList.add('interacting');
            });
        }
        browser.addEventListener('mouseleave', () => {
            browser.classList.remove('interacting');
        });

        // Add document-wide click/touch listener to exit interacting mode when clicking/tapping outside
        document.addEventListener('pointerdown', e => {
            if (!browser.contains(e.target) && !tabsColumn.contains(e.target)) {
                browser.classList.remove('interacting');
            }
        });

        // Listen to window resizing to update scale proportions dynamically
        window.addEventListener('resize', updateIframeScale);

        // Start the live preview before it enters view, without competing with the intro.
        const startPreview = () => {
            if (firstLoadTriggered) return;
            firstLoadTriggered = true;
            const activeTab = section.querySelector('.vibe-tab.active') || tabs[0];
            if (activeTab) switchProject(activeTab);
        };
        const previewObserver = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                startPreview();
                previewObserver.disconnect();
            }
        }, { rootMargin: '1200px 0px' });
        previewObserver.observe(section);

        // Recalculate iframe scale once the intro preloader unlocks
        if (document.body.classList.contains('intro-loading')) {
            const checkPreload = setInterval(() => {
                if (!document.body.classList.contains('intro-loading')) {
                    clearInterval(checkPreload);
                    setTimeout(updateIframeScale, 100);
                }
            }, 80);
        }
    };

    // Reusable Name Glitch & Focus Combo Controller
    const initNameFocus = (containerId, frameId) => {
        const container = document.getElementById(containerId);
        if (!container) return null;

        const words = container.querySelectorAll('.focus-word');
        const focusFrame = document.getElementById(frameId) || container.querySelector('#' + frameId);
        if (words.length === 0 || !focusFrame) return null;

        let currentIndex = 0;
        let loopInterval = null;
        let isHovered = false;

        const STATES_COUNT = words.length + 1; // individual words + combined state

        const updateFocus = (index) => {
            currentIndex = index;
            const isCombined = index === words.length;

            words.forEach((word, idx) => {
                if (isCombined || idx === index) {
                    word.classList.add('active');
                    word.style.opacity = '1';
                } else {
                    word.classList.remove('active');
                    word.style.opacity = '0.75';
                }
            });

            // Calculate active rect coordinates relative to container
            const parentRect = container.getBoundingClientRect();
            let x = 0, y = 0, width = 0, height = 0;

            if (isCombined) {
                // Combined state: stretch from the first word to the last word
                const firstRect = words[0].getBoundingClientRect();
                const lastRect = words[words.length - 1].getBoundingClientRect();
                
                const top = Math.min(firstRect.top, lastRect.top);
                const bottom = Math.max(firstRect.bottom, lastRect.bottom);
                
                x = firstRect.left - parentRect.left;
                y = top - parentRect.top;
                width = lastRect.right - firstRect.left;
                height = bottom - top;
            } else {
                const activeRect = words[index].getBoundingClientRect();
                x = activeRect.left - parentRect.left;
                y = activeRect.top - parentRect.top;
                width = activeRect.width;
                height = activeRect.height;
            }

            gsap.to(focusFrame, {
                x: x,
                y: y,
                width: width,
                height: height,
                opacity: 1,
                duration: 0.45,
                ease: 'power2.out'
            });
        };

        const startLoop = () => {
            if (loopInterval) clearInterval(loopInterval);
            loopInterval = setInterval(() => {
                if (!isHovered) {
                    const nextIndex = (currentIndex + 1) % STATES_COUNT;
                    updateFocus(nextIndex);
                }
            }, 2000);
        };

        const stopLoop = () => {
            if (loopInterval) {
                clearInterval(loopInterval);
                loopInterval = null;
            }
        };

        // Add hover listeners to words
        words.forEach((word, idx) => {
            word.addEventListener('mouseenter', () => {
                isHovered = true;
                stopLoop();
                updateFocus(idx);
            });

            word.addEventListener('mouseleave', () => {
                isHovered = false;
                // Add a slight delay before restarting the loop
                setTimeout(() => {
                    if (!isHovered && !loopInterval) {
                        startLoop();
                    }
                }, 1000);
            });
        });

        // Initialize focus positioning after web fonts paint
        setTimeout(() => {
            updateFocus(0);
            startLoop();
        }, 500);

        const resizeHandler = () => {
            updateFocus(currentIndex);
        };
        window.addEventListener('resize', resizeHandler);

        return {
            stop: () => {
                stopLoop();
                window.removeEventListener('resize', resizeHandler);
            },
            update: () => {
                updateFocus(currentIndex);
            }
        };
    };

    /* -----------------------------------------------
       DOT FIELD — Loading Screen Background Animation
       Ported from ReactBits DotField to vanilla JS/Canvas
       ----------------------------------------------- */
    const initDotField = () => {
        const canvas = document.getElementById('dot-field-canvas');
        if (!canvas) return null;

        const ctx = canvas.getContext('2d', { alpha: true });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        // ── Config (matching ReactBits usage params) ──────────────────
        const DOT_RADIUS    = 1.5;
        const DOT_SPACING   = 14;
        const BULGE_STR     = 67;
        const CURSOR_RADIUS = 500;
        const GRAD_FROM     = 'rgba(168, 85, 247, 0.35)';
        const GRAD_TO       = 'rgba(180, 151, 207, 0.25)';
        const TWO_PI        = Math.PI * 2;
        const STEP          = DOT_RADIUS + DOT_SPACING;

        let dots = [];
        let w = 0, h = 0;
        let frameCount = 0;
        let raf = null;
        let resizeTimer = null;

        const mouse = { x: -9999, y: -9999, prevX: -9999, prevY: -9999, speed: 0 };
        let engagement = 0;

        // ── Build dot grid ────────────────────────────────────────────
        const buildDots = () => {
            const cols = Math.floor(w / STEP);
            const rows = Math.floor(h / STEP);
            const padX = (w % STEP) / 2;
            const padY = (h % STEP) / 2;
            dots = [];
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const ax = padX + c * STEP + STEP / 2;
                    const ay = padY + r * STEP + STEP / 2;
                    dots.push({ ax, ay, sx: ax, sy: ay });
                }
            }
        };

        // ── Resize ────────────────────────────────────────────────────
        const doResize = () => {
            const rect = canvas.parentElement.getBoundingClientRect();
            w = rect.width;
            h = rect.height;
            canvas.width  = w * dpr;
            canvas.height = h * dpr;
            canvas.style.width  = `${w}px`;
            canvas.style.height = `${h}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            buildDots();
        };

        const onResize = () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(doResize, 100);
        };

        // ── Mouse ─────────────────────────────────────────────────────
        const onMouseMove = e => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
        };

        // Speed interval for engagement dampening
        const speedInterval = setInterval(() => {
            const dx = mouse.prevX - mouse.x;
            const dy = mouse.prevY - mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            mouse.speed += (dist - mouse.speed) * 0.5;
            if (mouse.speed < 0.001) mouse.speed = 0;
            mouse.prevX = mouse.x;
            mouse.prevY = mouse.y;
        }, 20);

        // ── Render loop ───────────────────────────────────────────────
        const tick = () => {
            frameCount++;
            const len = dots.length;
            const crSq = CURSOR_RADIUS * CURSOR_RADIUS;
            const rad  = DOT_RADIUS / 2;

            const targetEng = Math.min(mouse.speed / 5, 1);
            engagement += (targetEng - engagement) * 0.06;
            if (engagement < 0.001) engagement = 0;

            ctx.clearRect(0, 0, w, h);

            const grad = ctx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, GRAD_FROM);
            grad.addColorStop(1, GRAD_TO);
            ctx.fillStyle = grad;

            ctx.beginPath();

            for (let i = 0; i < len; i++) {
                const d = dots[i];
                const dx = mouse.x - d.ax;
                const dy = mouse.y - d.ay;
                const distSq = dx * dx + dy * dy;

                if (distSq < crSq && engagement > 0.01) {
                    const dist = Math.sqrt(distSq);
                    const t    = 1 - dist / CURSOR_RADIUS;
                    const push = t * t * BULGE_STR * engagement;
                    const ang  = Math.atan2(dy, dx);
                    d.sx += (d.ax - Math.cos(ang) * push - d.sx) * 0.15;
                    d.sy += (d.ay - Math.sin(ang) * push - d.sy) * 0.15;
                } else {
                    d.sx += (d.ax - d.sx) * 0.1;
                    d.sy += (d.ay - d.sy) * 0.1;
                }

                ctx.moveTo(d.sx + rad, d.sy);
                ctx.arc(d.sx, d.sy, rad, 0, TWO_PI);
            }

            ctx.fill();
            raf = requestAnimationFrame(tick);
        };

        // ── Init ──────────────────────────────────────────────────────
        doResize();
        window.addEventListener('resize', onResize);
        window.addEventListener('mousemove', onMouseMove, { passive: true });
        raf = requestAnimationFrame(tick);

        // ── Cleanup — call once loader finishes ───────────────────────
        return () => {
            cancelAnimationFrame(raf);
            clearInterval(speedInterval);
            clearTimeout(resizeTimer);
            window.removeEventListener('resize', onResize);
            window.removeEventListener('mousemove', onMouseMove);
        };
    };

    /* -----------------------------------------------
       INTRO LOADER SEQUENCE — REAL RESOURCE PRELOADER
       ----------------------------------------------- */
    const initIntroLoader = () => {
        const loaderBar     = document.getElementById('loader-bar');
        const loaderPct     = document.getElementById('loader-percentage');
        const bodyEl        = document.body;

        // Run the hero name glitch + focus animation immediately
        const nameAnim    = initNameFocus('hero-name', 'name-focus-frame');
        const destroyDots = initDotField();

        if (!loaderBar || !loaderPct) {
            bodyEl.classList.remove('intro-loading');
            window.dispatchEvent(new Event('resize'));
            return;
        }

        /* ── Resources to preload ─────────────────────────── */
        const RESOURCES = [
            // Only small first-view assets belong in the intro's critical path.
            // Gallery, resume and experience images retain their original quality and load lazily.
            // Hero / key tech icons
            './icons/python.svg',       './icons/django.svg',      './icons/postgresql.svg',
            './icons/flutter.svg',      './icons/docker.svg',      './icons/redis.svg',
            './icons/javascript.svg',   './icons/html5.svg',       './icons/css3.svg',
            './icons/git.svg',          './icons/github.svg',      './icons/linux.svg',
            './icons/firebase.svg',     './icons/mysql.svg',       './icons/celery.svg',
            './icons/springboot.svg',   './icons/dart.svg',        './icons/gnubash.svg',
            './icons/postman.svg',      './icons/jsonwebtokens.svg','./icons/cloudflare.svg',
            './icons/opencv.svg',       './icons/numpy.svg',       './icons/pandas.svg',
            './icons/letsencrypt.svg',  './icons/githubcopilot.svg','./icons/ollama.svg',
        ];

        const TOTAL_RESOURCES = RESOURCES.length;
        let   loadedCount     = 0;
        let   allDone         = false;
        const MIN_MS          = 2500;
        const startTime       = performance.now();

        // Kick off actual image preloading in parallel
        RESOURCES.forEach(src => {
            const img = new Image();
            img.onload = img.onerror = () => {
                loadedCount++;
                if (loadedCount >= TOTAL_RESOURCES) allDone = true;
            };
            img.src = src;
        });

        // Also wait for web fonts
        if (document.fonts) {
            document.fonts.ready.then(() => {
                // fonts are one implicit "resource"; count them done
                if (nameAnim) nameAnim.update();
            });
        }

        /* ── rAF tick — drives the bar each frame ─────────── */
        let displayed  = 0; // current displayed %
        let revealed   = false;

        const reveal = () => {
            if (revealed) return;
            revealed = true;

            // Snap remaining gap to 100% with a quick GSAP tween
            const snapObj = { v: displayed };
            gsap.to(snapObj, {
                v: 100,
                duration: 0.25,
                ease: 'power2.out',
                onUpdate: () => {
                    loaderBar.style.width  = `${snapObj.v}%`;
                    loaderPct.textContent  = `${Math.round(snapObj.v)}%`;
                },
                onComplete: () => {
                    setTimeout(() => {
                        bodyEl.classList.remove('intro-loading');
                        // Dispatch resize event to trigger layout calculations (like Masonry)
                        window.dispatchEvent(new Event('resize'));
                        if (window.ScrollTrigger) ScrollTrigger.refresh();
                        setTimeout(() => { if (nameAnim) nameAnim.update(); }, 400);
                        // Let CSS fade-out finish (0.6s), then kill the DotField loop
                        setTimeout(() => { if (destroyDots) destroyDots(); }, 600);
                    }, 200);
                }
            });
        };

        const tick = () => {
            if (revealed) return;

            const elapsed      = performance.now() - startTime;
            const timeProgress = Math.min(elapsed / MIN_MS, 1); // 0.0 -> 1.0

            const resourceRatio = (loadedCount / TOTAL_RESOURCES);
            // Smooth target percentage: climbs steadily with time even on cached assets
            const target = (allDone && elapsed >= MIN_MS)
                ? 100
                : Math.min(timeProgress * 98, (resourceRatio * 0.25 + timeProgress * 0.75) * 98);

            // Smooth the displayed value — lerp toward target
            displayed += (target - displayed) * 0.14;
            if (target === 100 && displayed > 99) displayed = 100;

            loaderBar.style.width  = `${displayed}%`;
            loaderPct.textContent  = `${Math.round(displayed)}%`;

            if (displayed >= 99.5 && elapsed >= MIN_MS) {
                reveal();
            } else {
                requestAnimationFrame(tick);
            }
        };

        requestAnimationFrame(tick);

        // Hard fallback: force reveal if connection is slow
        setTimeout(() => reveal(), MIN_MS + 1000);
    };

    /* -----------------------------------------------
       CARD INTERACTION EFFECTS (MagicBento)
    ----------------------------------------------- */
    function initSingleCardEffect(card) {
        if (!card) return;

        // If it is a gallery item (.item-wrapper), target the inner image container (.item-img)
        // for spotlight and transforms to avoid breaking masonry layout positioning!
        const interactiveTarget = card.classList.contains('item-wrapper') 
            ? card.querySelector('.item-img') 
            : card;

        if (!interactiveTarget) return;

        // Programmatically inject spotlight element if not exists (prepended behind content)
        let spotlight = interactiveTarget.querySelector('.card-spotlight');
        if (!spotlight) {
            spotlight = document.createElement('div');
            spotlight.className = 'card-spotlight';
            if (card.classList.contains('vibe-tab')) {
                const clip = document.createElement('div');
                clip.className = 'card-spotlight-clip';
                clip.appendChild(spotlight);
                interactiveTarget.insertBefore(clip, interactiveTarget.firstChild);
            } else {
                interactiveTarget.insertBefore(spotlight, interactiveTarget.firstChild);
            }
        }

        const stopTracking = () => {
            if (!spotlight.classList.contains('is-tracking')) return;
            spotlight.classList.remove('is-tracking');
            if (!window.gsap) return;

            // Reset tilt & magnetism on the interactiveTarget
            gsap.to(interactiveTarget, {
                x: 0,
                y: 0,
                rotateX: 0,
                rotateY: 0,
                duration: 0.5,
                ease: 'power3.out',
                overwrite: 'auto'
            });
        };

        const trackPointer = (e) => {
            if (e.pointerType === 'touch') return;

            const rect = interactiveTarget.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            spotlight.style.setProperty('--glow-x', `${(x / rect.width) * 100}%`);
            spotlight.style.setProperty('--glow-y', `${(y / rect.height) * 100}%`);
            spotlight.classList.add('is-tracking');
            if (!window.gsap) return;

            // 3D Tilt calculation
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -6; // max 6 deg tilt
            const rotateY = ((x - centerX) / centerX) * 6;  // max 6 deg tilt

            gsap.to(interactiveTarget, {
                rotateX,
                rotateY,
                duration: 0.2,
                ease: 'power2.out',
                transformPerspective: 1000,
                overwrite: 'auto'
            });

            // Magnetism calculation
            const magnetX = (x - centerX) * 0.04; // max 4% pull
            const magnetY = (y - centerY) * 0.04;

            gsap.to(interactiveTarget, {
                x: magnetX,
                y: magnetY,
                duration: 0.3,
                ease: 'power2.out',
                overwrite: 'auto'
            });
        };

        card.addEventListener('pointerenter', trackPointer, { passive: true });
        card.addEventListener('pointermove', trackPointer, { passive: true });
        card.addEventListener('pointerleave', stopTracking, { passive: true });
        card.addEventListener('pointercancel', stopTracking, { passive: true });
    }

    function initCardEffects() {
        const cards = document.querySelectorAll('.project-card, .edu-card, .vibe-tab, .stat-card, .about-card, .timeline-item, .api-playground');
        if (!cards.length) return;

        cards.forEach(card => initSingleCardEffect(card));
    }

    /* -----------------------------------------------
       VIDEO LIGHTBOX
    ----------------------------------------------- */
    function initVideoLightbox() {
        const videoLightbox = document.getElementById('video-lightbox');
        const lightboxVideo = document.getElementById('lightbox-video');
        const videoCloseBtn = document.querySelector('.video-close-btn');
        const videoTriggers = document.querySelectorAll('.video-trigger');

        if (videoLightbox && lightboxVideo) {
            window.openVideoLightbox = (videoSrc, videoTitle) => {
                if (!videoLightbox || !lightboxVideo) return;
                lightboxVideo.src = videoSrc;
                const captionEl = document.getElementById('video-lightbox-caption');
                if (captionEl) captionEl.textContent = videoTitle || 'Video Demo';
                videoLightbox.classList.add('active');
                videoLightbox.setAttribute('aria-hidden', 'false');
                lightboxVideo.load();
                lightboxVideo.play().catch(err => {
                    console.log("Auto-play prevented or failed:", err);
                });
            };

            document.addEventListener('click', (e) => {
                const trigger = e.target.closest('.video-trigger');
                if (trigger) {
                    e.preventDefault();
                    const videoSrc = trigger.getAttribute('data-video');
                    const videoTitle = trigger.getAttribute('data-title') || 'Video Demo';
                    window.openVideoLightbox(videoSrc, videoTitle);
                }
            });

            const closeVideoLightbox = () => {
                videoLightbox.classList.remove('active');
                videoLightbox.setAttribute('aria-hidden', 'true');
                // Pause and reset video
                lightboxVideo.pause();
                lightboxVideo.src = "";
            };

            if (videoCloseBtn) {
                videoCloseBtn.addEventListener('click', closeVideoLightbox);
            }

            videoLightbox.addEventListener('click', (e) => {
                if (e.target === videoLightbox) {
                    closeVideoLightbox();
                }
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && videoLightbox.classList.contains('active')) {
                    closeVideoLightbox();
                }
            });
        }
    }

    /* -----------------------------------------------
       FOOTER SUBSCRIBE FORM
    ----------------------------------------------- */
    function initFooterSubscribe() {
        const form = document.getElementById('subscribe-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = form.querySelector('.memail');
            const messageEl = form.querySelector('.mchimp-message');
            if (!input || !messageEl) return;

            const email = input.value.trim();
            if (!email) {
                messageEl.textContent = 'Please enter an email address.';
                messageEl.className = 'mchimp-message error';
                messageEl.style.display = 'block';
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                messageEl.textContent = 'Please enter a valid email address.';
                messageEl.className = 'mchimp-message error';
                messageEl.style.display = 'block';
                return;
            }

            // Simulate form submission success
            messageEl.textContent = 'Thank you for subscribing!';
            messageEl.className = 'mchimp-message success';
            messageEl.style.display = 'block';
            input.value = '';

            // Auto-hide success message after 5 seconds
            setTimeout(() => {
                messageEl.style.transition = 'opacity 0.4s ease';
                messageEl.style.opacity = '0';
                setTimeout(() => {
                    messageEl.style.display = 'none';
                    messageEl.style.opacity = '1';
                }, 400);
            }, 5000);
        });
    }

    /* -----------------------------------------------
       DYNAMIC CYCLIST TEXT REVEAL BINDING
    ----------------------------------------------- */
    function initCyclistTextReveal() {
        const bike = document.querySelector('.footer_bg_two');
        const text = document.querySelector('.footer_center_reveal_text');
        if (!bike || !text) return;

        // Keep the original -350px → container-width route using compositor transforms.
        // Animating `left` made the entire page perform layout even with the footer offscreen.
        const track = bike.parentElement;
        const trackObserver = new ResizeObserver(entries => {
            track.style.setProperty('--footer-travel-width', `${entries[0].contentRect.width}px`);
        });
        trackObserver.observe(track);

        let raf = null;
        let visible = false;
        let lastClip = '';
        function updateReveal() {
            raf = null;
            if (!visible || document.hidden) return;
            // Complete both reads before the write to avoid forcing layout every frame.
            const bikeRect = bike.getBoundingClientRect();
            const textRect = text.getBoundingClientRect();
            if (textRect.width > 0) {
                const progress = Math.max(0, Math.min(100,
                    ((bikeRect.left - 6 - textRect.left) / textRect.width) * 100));
                const clip = `inset(0 ${100 - progress}% 0 0)`;
                if (clip !== lastClip) {
                    text.style.clipPath = clip;
                    lastClip = clip;
                }
            }
            raf = requestAnimationFrame(updateReveal);
        }
        const syncReveal = () => {
            if (visible && !document.hidden) {
                if (raf === null) raf = requestAnimationFrame(updateReveal);
            } else if (raf !== null) {
                cancelAnimationFrame(raf);
                raf = null;
            }
        };
        const observer = new IntersectionObserver(entries => {
            visible = entries[0].isIntersecting;
            syncReveal();
        }, { rootMargin: '100px' });
        observer.observe(bike.closest('footer') || bike.parentElement);
        document.addEventListener('visibilitychange', syncReveal);
    }

    /* -----------------------------------------------
       REACT BITS COUNTUP COMPONENT INTEGRATION
       mode: "count", easing: easeOut (cubicBezier), trigger: "view",
       replayOnHover: true, format: "standard"
    ----------------------------------------------- */
    function initCountUp() {
        const cards = document.querySelectorAll('.stats-grid .stat-card');
        if (!cards.length) return;

        function cubicBezier(x1, y1, x2, y2) {
            return function(t) {
                if (t <= 0) return 0;
                if (t >= 1) return 1;
                let currentT = t;
                for (let i = 0; i < 6; i++) {
                    const currentX = 3 * (1 - currentT) * (1 - currentT) * currentT * x1 + 3 * (1 - currentT) * currentT * currentT * x2 + currentT * currentT * currentT;
                    const derivativeX = 3 * (1 - currentT) * (1 - currentT) * x1 + 6 * (1 - currentT) * currentT * (x2 - x1) + 3 * currentT * currentT * (1 - x2);
                    if (Math.abs(derivativeX) < 1e-6) break;
                    currentT -= (currentX - t) / derivativeX;
                }
                currentT = Math.min(1, Math.max(0, currentT));
                return 3 * (1 - currentT) * (1 - currentT) * currentT * y1 + 3 * (1 - currentT) * currentT * currentT * y2 + currentT * currentT * currentT;
            };
        }
        const easeOut = cubicBezier(0.33, 1, 0.68, 1);

        const runCountUp = (card, isReplay = false) => {
            const valEl = card.querySelector('.count-up-value');
            if (!valEl) return;

            const targetStr = card.getAttribute('data-count-target') || '0';
            const target = parseFloat(targetStr) || 0;
            const decimals = parseInt(card.getAttribute('data-decimals') ?? (targetStr.includes('.') ? targetStr.split('.')[1].length : 0), 10);
            const duration = 1600; // 1.6s
            const startTime = performance.now();
            const startVal = 0;

            if (card._isCountAnimating && !isReplay) return;
            if (card._countRafId) cancelAnimationFrame(card._countRafId);
            card._isCountAnimating = true;

            const step = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(1, Math.max(0, elapsed / duration));
                const easedProgress = easeOut(progress);
                const currentVal = startVal + (target - startVal) * easedProgress;

                valEl.textContent = currentVal.toFixed(decimals);

                if (progress < 1) {
                    card._countRafId = requestAnimationFrame(step);
                } else {
                    valEl.textContent = target.toFixed(decimals);
                    card._isCountAnimating = false;
                    card._countRafId = null;
                }
            };

            card._countRafId = requestAnimationFrame(step);
        };

        const triggerInitial = (card) => {
            if (document.body.classList.contains('intro-loading')) {
                const checkLoader = setInterval(() => {
                    if (!document.body.classList.contains('intro-loading')) {
                        clearInterval(checkLoader);
                        setTimeout(() => runCountUp(card, false), 200);
                    }
                }, 100);
            } else {
                runCountUp(card, false);
            }
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    triggerInitial(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });

        cards.forEach((card) => {
            observer.observe(card);

            card.addEventListener('mouseenter', () => {
                if (!card._isCountAnimating && !document.body.classList.contains('intro-loading')) {
                    runCountUp(card, true);
                }
            });
        });
    }

    /* ── Journey Timeline Curves (Unified Vertical Timeline with Sequential Reveal) ─── */
    function initJourneyTimeline() {
        const timeline = document.querySelector('.journey-timeline');
        if (!timeline) return;

        const path = timeline.querySelector('.journey-line-path');
        const items = Array.from(timeline.querySelectorAll('.journey-item'));
        const endMarker = timeline.querySelector('.journey-end-marker');
        const endDot = timeline.querySelector('.journey-end-dot');

        let isAnimated = false;
        let animTL = null;

        function getLengthAtY(targetY) {
            if (!path) return 0;
            const total = path.getTotalLength();
            let low = 0;
            let high = total;
            for (let i = 0; i < 20; i++) {
                const mid = (low + high) / 2;
                const pt = path.getPointAtLength(mid);
                if (pt.y < targetY) {
                    low = mid;
                } else {
                    high = mid;
                }
            }
            return (low + high) / 2;
        }

        function updatePath() {
            const dots = timeline.querySelectorAll('.journey-dot');
            if (!path || dots.length === 0) return;

            const containerRect = timeline.getBoundingClientRect();
            if (containerRect.width === 0 || containerRect.height === 0) return;

            const points = Array.from(dots).map(dot => {
                const r = dot.getBoundingClientRect();
                return {
                    x: r.left - containerRect.left + r.width / 2,
                    y: r.top - containerRect.top + r.height / 2
                };
            });

            if (points.length === 0) return;

            let endPoint = null;
            if (endDot) {
                const er = endDot.getBoundingClientRect();
                endPoint = {
                    x: er.left - containerRect.left + er.width / 2,
                    y: er.top - containerRect.top + er.height / 2
                };
            }

            const x = points[0].x;
            const topY = Math.max(0, points[0].y - 35);
            const waveW = 8.5;
            const curveH = 70;
            const leadTop = 18; // curve positioned near the start of each experience

            const createChicane = (yA, yB) => {
                const h = yB - yA;
                const cp1y = yA + h * 0.22;
                const cp2y = yA + h * 0.32;
                const midX = x + waveW;
                const midY = yA + h * 0.50;
                const cp3y = yA + h * 0.68;
                const cp4y = yA + h * 0.78;

                return ` C ${x.toFixed(1)} ${cp1y.toFixed(1)}, ${midX.toFixed(1)} ${cp2y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}` +
                       ` C ${midX.toFixed(1)} ${cp3y.toFixed(1)}, ${x.toFixed(1)} ${cp4y.toFixed(1)}, ${x.toFixed(1)} ${yB.toFixed(1)}`;
            };

            let d = `M ${x.toFixed(1)} ${topY.toFixed(1)} L ${x.toFixed(1)} ${points[0].y.toFixed(1)}`;

            // Experience 1: curve positioned near the start, then straight descent to dot 2
            for (let i = 0; i < points.length - 1; i++) {
                const p1 = points[i];
                const p2 = points[i + 1];
                const yA = p1.y + leadTop;
                const yB = Math.min(p2.y - 15, yA + curveH);

                d += ` L ${x.toFixed(1)} ${yA.toFixed(1)}`;
                d += createChicane(yA, yB);
                d += ` L ${x.toFixed(1)} ${p2.y.toFixed(1)}`;
            }

            // Experience 2: curve positioned near the start, then straight descent to hollow end dot
            const lastPoint = points[points.length - 1];
            if (endPoint && endPoint.y > lastPoint.y + leadTop + 20) {
                const yA = lastPoint.y + leadTop;
                const yB = Math.min(endPoint.y - 15, yA + curveH);

                d += ` L ${x.toFixed(1)} ${yA.toFixed(1)}`;
                d += createChicane(yA, yB);
                d += ` L ${x.toFixed(1)} ${endPoint.y.toFixed(1)}`;
            } else if (endPoint) {
                d += ` L ${endPoint.x.toFixed(1)} ${endPoint.y.toFixed(1)}`;
            }

            path.setAttribute('d', d);

            // If animation hasn't started yet, keep path hidden ready for animation
            if (!isAnimated && !animTL) {
                const len = path.getTotalLength();
                if (len > 0) {
                    path.style.strokeDasharray = `${len} ${len}`;
                    path.style.strokeDashoffset = `${len}`;
                }
            }
        }

        // Setup checkpoint-by-checkpoint scroll-triggered animation
        function setupAnimation() {
            if (!window.gsap) return;

            // Check reduced motion preference
            const visualCol = document.querySelector('.journey-visual-column');
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                isAnimated = true;
                if (visualCol) gsap.set(visualCol, { opacity: 1, y: 0 });
                return;
            }

            if (window.ScrollTrigger) {
                gsap.registerPlugin(ScrollTrigger);
            }

            if (visualCol) gsap.set(visualCol, { opacity: 0, y: 24 });

            // Set initial hidden states before animation triggers
            items.forEach((item) => {
                const dotWrap = item.querySelector('.journey-dot-wrap');
                const year = item.querySelector('.journey-year');
                const content = item.querySelector('.journey-content');
                if (dotWrap) gsap.set(dotWrap, { opacity: 0, scale: 0 });
                if (year) gsap.set(year, { opacity: 0, x: -14 });
                if (content) gsap.set(content, { opacity: 0, y: 24 });
            });

            if (endMarker) {
                const endDotWrap = endMarker.querySelector('.journey-dot-wrap');
                if (endDotWrap) gsap.set(endDotWrap, { opacity: 0, scale: 0 });
            }

            const state = {
                m1Done: false,
                m2Done: false,
                endDone: false
            };

            const runWithLoaderCheck = (fn) => {
                if (document.body.classList.contains('intro-loading')) {
                    const check = setInterval(() => {
                        if (!document.body.classList.contains('intro-loading')) {
                            clearInterval(check);
                            setTimeout(fn, 150);
                        }
                    }, 60);
                } else {
                    fn();
                }
            };

            const playJourneyAnimation = () => {
                if (isAnimated) return;
                isAnimated = true;

                updatePath();
                const totalLen = path.getTotalLength();
                if (totalLen <= 0) {
                    if (visualCol) gsap.set(visualCol, { opacity: 1, y: 0 });
                    items.forEach(item => {
                        const dotWrap = item.querySelector('.journey-dot-wrap');
                        const year = item.querySelector('.journey-year');
                        const content = item.querySelector('.journey-content');
                        if (dotWrap) gsap.set(dotWrap, { opacity: 1, scale: 1 });
                        if (year) gsap.set(year, { opacity: 1, x: 0 });
                        if (content) gsap.set(content, { opacity: 1, y: 0 });
                    });
                    if (endMarker) {
                        const endDotWrap = endMarker.querySelector('.journey-dot-wrap');
                        if (endDotWrap) gsap.set(endDotWrap, { opacity: 1, scale: 1 });
                    }
                    return;
                }

                const dots = timeline.querySelectorAll('.journey-dot');
                const containerRect = timeline.getBoundingClientRect();
                
                // Dot 1 offset along path
                const cp1Y = dots[0] ? (dots[0].getBoundingClientRect().top - containerRect.top + dots[0].getBoundingClientRect().height / 2) : 0;
                const cp1Len = cp1Y > 0 ? getLengthAtY(cp1Y) : 35;
                const offset1 = Math.max(0, totalLen - cp1Len);

                // Dot 2 offset along path
                const cp2Y = dots[1] ? (dots[1].getBoundingClientRect().top - containerRect.top + dots[1].getBoundingClientRect().height / 2) : 0;
                const cp2Len = cp2Y > 0 ? getLengthAtY(cp2Y) : totalLen * 0.72;
                const offset2 = Math.max(0, totalLen - cp2Len);

                const item0 = items[0];
                const dotWrap0 = item0 ? item0.querySelector('.journey-dot-wrap') : null;
                const year0 = item0 ? item0.querySelector('.journey-year') : null;
                const content0 = item0 ? item0.querySelector('.journey-content') : null;

                const item1 = items[1];
                const dotWrap1 = item1 ? item1.querySelector('.journey-dot-wrap') : null;
                const year1 = item1 ? item1.querySelector('.journey-year') : null;
                const content1 = item1 ? item1.querySelector('.journey-content') : null;

                const endDotWrap = endMarker ? endMarker.querySelector('.journey-dot-wrap') : null;

                const tl = gsap.timeline({
                    onComplete: () => {
                        path.style.strokeDasharray = '';
                        path.style.strokeDashoffset = '';
                        if (visualCol) gsap.set(visualCol, { clearProps: 'all' });
                        items.forEach(item => {
                            const content = item.querySelector('.journey-content');
                            if (content) gsap.set(content, { clearProps: 'all' });
                        });
                    }
                });

                // 1. Left visual column enters smoothly
                if (visualCol) {
                    tl.to(visualCol, {
                        opacity: 1,
                        y: 0,
                        duration: 0.5,
                        ease: 'power2.out'
                    }, 0);
                }

                // 2. Stroke begins drawing immediately from top to first checkpoint dot
                tl.to(path, {
                    strokeDashoffset: offset1,
                    duration: 0.35,
                    ease: 'power2.out'
                }, 0.05);

                // 3. Dot 1 pops open & First experience card slides into place
                if (dotWrap0) {
                    tl.to(dotWrap0, { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(2)' }, '-=0.12');
                }
                if (year0) {
                    tl.to(year0, { opacity: 1, x: 0, duration: 0.28, ease: 'power2.out' }, '<0.05');
                }
                if (content0) {
                    tl.to(content0, { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out' }, '-=0.15');
                }

                // 4. Line continues seamlessly without pausing through S-chicane to Dot 2
                tl.to(path, {
                    strokeDashoffset: offset2,
                    duration: 0.48,
                    ease: 'power1.inOut'
                }, '-=0.15');

                // 5. Dot 2 pops open & Second experience card slides into place
                if (dotWrap1) {
                    tl.to(dotWrap1, { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(2)' }, '-=0.12');
                }
                if (year1) {
                    tl.to(year1, { opacity: 1, x: 0, duration: 0.28, ease: 'power2.out' }, '<0.05');
                }
                if (content1) {
                    tl.to(content1, { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out' }, '-=0.15');
                }

                // 6. Line finishes down to End marker
                tl.to(path, {
                    strokeDashoffset: 0,
                    duration: 0.32,
                    ease: 'power1.out'
                }, '-=0.1');

                if (endDotWrap) {
                    tl.to(endDotWrap, { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(2)' }, '-=0.12');
                }
            };

            const triggerTarget = document.querySelector('.journey-layout-wrapper') || timeline;

            // Register scroll trigger for experience journey
            if (window.ScrollTrigger) {
                ScrollTrigger.create({
                    trigger: triggerTarget,
                    start: 'top 88%',
                    once: true,
                    onEnter: () => runWithLoaderCheck(playJourneyAnimation)
                });
            } else if (window.IntersectionObserver) {
                const obs = new IntersectionObserver((entries) => {
                    entries.forEach((e) => {
                        if (e.isIntersecting) {
                            runWithLoaderCheck(playJourneyAnimation);
                            obs.disconnect();
                        }
                    });
                }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });
                obs.observe(triggerTarget);
            } else {
                runWithLoaderCheck(playJourneyAnimation);
            }
        }

        updatePath();
        setupAnimation();

        window.addEventListener('resize', () => {
            if (animTL && animTL.isActive()) {
                animTL.progress(1);
            }
            updatePath();
        });

        if (window.ResizeObserver) {
            const ro = new ResizeObserver(() => updatePath());
            ro.observe(timeline);
        }

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(updatePath);
        }

        setTimeout(updatePath, 200);
        setTimeout(updatePath, 800);
    }

    /* ── Designed Section Title Separator ─── */
    function initSectionTitleSeparators() {
        const svgTemplate = `
            <path class="section-title-branch branch-left" />
            <path class="section-title-branch branch-right" />
            <circle class="section-title-node node-ring-left" r="5" />
            <circle class="section-title-node node-ring-right" r="5" />
            <circle class="section-title-node node-dot-left" r="4.5" />
            <circle class="section-title-node node-dot-right" r="4.5" />
            <g class="section-title-sparkle-anchor">
                <path class="sparkle-ray" d="m-15-15 4.5 4.5m21 21 4.5 4.5m0-30-4.5 4.5m-21 21-4.5 4.5" />
                <path class="sparkle-star" d="M0-15q0 15 15 15-15 0-15 15 0-15-15-15 15 0 15-15Z" />
            </g>
        `;

        const revealContentByWrap = new Map();
        const observer = window.IntersectionObserver && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    const wrap = entry.target;
                    wrap.querySelector('.section-title-svg').classList.replace('is-awaiting-reveal', 'is-revealing');
                    revealContentByWrap.get(wrap)?.();
                    revealContentByWrap.delete(wrap);
                    observer.unobserve(wrap);
                }
            }, { threshold: 0.35 })
            : null;

        for (const title of document.querySelectorAll('.section-title')) {
            let wrap = title.closest('.section-title-graphic-wrap');
            if (!wrap) {
                wrap = document.createElement('div');
                wrap.className = 'section-title-graphic-wrap';
                title.before(wrap);
                wrap.append(title);
            }

            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'section-title-svg');
            svg.setAttribute('aria-hidden', 'true');
            svg.innerHTML = svgTemplate;
            wrap.prepend(svg);

            const branchLeft = svg.querySelector('.branch-left');
            const branchRight = svg.querySelector('.branch-right');
            const ringLeft = svg.querySelector('.node-ring-left');
            const ringRight = svg.querySelector('.node-ring-right');
            const dotLeft = svg.querySelector('.node-dot-left');
            const dotRight = svg.querySelector('.node-dot-right');
            const sparkleAnchor = svg.querySelector('.section-title-sparkle-anchor');
            const section = wrap.closest('.section');

            function updateGeometry() {
                const wrapRect = wrap.getBoundingClientRect();
                const titleRect = title.getBoundingClientRect();
                if (wrapRect.width === 0 || titleRect.width === 0) return;

                const centerX = wrapRect.width / 2;
                const isMobile = wrapRect.width < 640;

                const titleBottomRel = title.offsetTop + title.offsetHeight;

                // Even vertical spacing between Title, Line Divider (sparkle/dip), and Subtitle:
                // Total space between Title bottom and Subtitle top is ~62px desktop / ~50px mobile.
                // Center dip & sparkle are positioned at exactly half of this distance:
                // 34px desktop / 26px mobile below Title bottom.
                const dipY = titleBottomRel + (isMobile ? 26 : 34);
                const cradleDepth = isMobile ? 18 : 20;
                const baseLineY = dipY - cradleDepth;

                const halfTitle = titleRect.width / 2;

                // Center sparkle geometry: 30px wide star with 8.5px clean gap before lines start
                const starTip = 14.5;
                const starGap = 8.5;
                const lineStartLeftX = centerX - starTip - starGap; // ~ centerX - 23
                const lineStartRightX = centerX + starTip + starGap; // ~ centerX + 23

                // Outer terminal solid dots: capped max-width so separator stays compact and never over-stretches
                const maxLineWidth = isMobile ? wrapRect.width - 32 : Math.min(wrapRect.width - 48, 960);
                const dotLeftX = centerX - maxLineWidth / 2;
                const dotRightX = centerX + maxLineWidth / 2;

                // Bounded cradle dip span: keeps the S-curve tight, steep, and elegant like the short titles
                // Never allow the cradle dip to over-stretch into a flat saggy line on wide titles
                const cradleDipSpan = isMobile ? Math.min(Math.max(halfTitle * 0.7, 85), 115) : Math.min(Math.max(halfTitle * 0.55, 105), 140);
                const sCurveTopLeftX = centerX - cradleDipSpan;
                const sCurveTopRightX = centerX + cradleDipSpan;

                // Hollow rings placed outside the cradle curve with balanced wing clearance
                const ringDistFromCurve = isMobile ? 18 : Math.min(38, (dotRightX - sCurveTopRightX) * 0.22);
                const ringLeftX = Math.max(dotLeftX + 36, sCurveTopLeftX - ringDistFromCurve);
                const ringRightX = Math.min(dotRightX - 36, sCurveTopRightX + ringDistFromCurve);

                // Bottom of S-curve reaches dip level smoothly
                const sCurveBotLeftX = Math.min(lineStartLeftX - 25, sCurveTopLeftX + (lineStartLeftX - sCurveTopLeftX) * 0.55);
                const sCurveBotRightX = Math.max(lineStartRightX + 25, sCurveTopRightX - (sCurveTopRightX - lineStartRightX) * 0.55);

                const flatLeftX = Math.min(lineStartLeftX, sCurveBotLeftX);
                const flatRightX = Math.max(lineStartRightX, sCurveBotRightX);

                // Position the circular nodes with fixed cx, cy and radial sizing
                if (ringLeft) {
                    ringLeft.setAttribute('cx', ringLeftX.toFixed(1));
                    ringLeft.setAttribute('cy', baseLineY.toFixed(1));
                }
                if (ringRight) {
                    ringRight.setAttribute('cx', ringRightX.toFixed(1));
                    ringRight.setAttribute('cy', baseLineY.toFixed(1));
                }
                if (dotLeft) {
                    dotLeft.setAttribute('cx', dotLeftX.toFixed(1));
                    dotLeft.setAttribute('cy', baseLineY.toFixed(1));
                }
                if (dotRight) {
                    dotRight.setAttribute('cx', dotRightX.toFixed(1));
                    dotRight.setAttribute('cy', baseLineY.toFixed(1));
                }

                // Position the center sparkle anchor permanently at (centerX, dipY)
                if (sparkleAnchor) {
                    sparkleAnchor.setAttribute('transform', `translate(${centerX.toFixed(1)}, ${dipY.toFixed(1)})`);
                }

                // S-curve descent control points (smooth horizontal tangents at both ends)
                const sCurveSpanL = flatLeftX - sCurveTopLeftX;
                const cp1x = (flatLeftX - sCurveSpanL * 0.45).toFixed(1);
                const cp1y = dipY.toFixed(1);
                const cp2x = (sCurveTopLeftX + sCurveSpanL * 0.45).toFixed(1);
                const cp2y = baseLineY.toFixed(1);

                // Left branch: starts at (lineStartLeftX, dipY), runs horizontally through flat trough,
                // S-curves up to (sCurveTopLeftX, baseLineY), then runs horizontally through hollow ring to dotLeftX
                const dLeft = `M ${lineStartLeftX.toFixed(1)} ${dipY.toFixed(1)} ` +
                              `L ${flatLeftX.toFixed(1)} ${dipY.toFixed(1)} ` +
                              `C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${sCurveTopLeftX.toFixed(1)} ${baseLineY.toFixed(1)} ` +
                              `L ${dotLeftX.toFixed(1)} ${baseLineY.toFixed(1)}`;
                branchLeft.setAttribute('d', dLeft);

                // Right branch: symmetrical
                const sCurveSpanR = sCurveTopRightX - flatRightX;
                const cp3x = (flatRightX + sCurveSpanR * 0.45).toFixed(1);
                const cp3y = dipY.toFixed(1);
                const cp4x = (sCurveTopRightX - sCurveSpanR * 0.45).toFixed(1);
                const cp4y = baseLineY.toFixed(1);

                const dRight = `M ${lineStartRightX.toFixed(1)} ${dipY.toFixed(1)} ` +
                               `L ${flatRightX.toFixed(1)} ${dipY.toFixed(1)} ` +
                               `C ${cp3x} ${cp3y}, ${cp4x} ${cp4y}, ${sCurveTopRightX.toFixed(1)} ${baseLineY.toFixed(1)} ` +
                               `L ${dotRightX.toFixed(1)} ${baseLineY.toFixed(1)}`;
                branchRight.setAttribute('d', dRight);

            }

            updateGeometry();
            if (window.ResizeObserver) {
                new ResizeObserver(updateGeometry).observe(wrap);
            } else {
                window.addEventListener('resize', updateGeometry);
            }
            document.fonts?.ready.then(updateGeometry);

            if (!observer) continue;
            svg.classList.add('is-awaiting-reveal');
            if (window.gsap && section) {
                const belowElements = Array.from(section.children).filter(element =>
                    element !== wrap && !element.matches('.journey-timeline, .journey-layout-wrapper, .section-title-svg, .section-title')
                );
                gsap.set(title, { opacity: 0, y: 16 });
                gsap.set(belowElements, { opacity: 0, y: 22 });
                revealContentByWrap.set(wrap, () => {
                    gsap.timeline({
                        onComplete: () => {
                            if (section.id === 'gallery' || section.querySelector('.masonry-container')) {
                                window.dispatchEvent(new Event('resize'));
                            }
                        }
                    })
                        .to(title, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0)
                        .to(belowElements, { opacity: 1, y: 0, duration: 0.42, stagger: 0.08, ease: 'power2.out', clearProps: 'all' }, 0.32);
                });
            }
        }

        if (!observer) return;
        const observeDividers = () => {
            document.querySelectorAll('.section-title-graphic-wrap').forEach(wrap => observer.observe(wrap));
        };
        if (!document.body.classList.contains('intro-loading')) {
            observeDividers();
            return;
        }
        const loaderObserver = new MutationObserver(() => {
            if (document.body.classList.contains('intro-loading')) return;
            loaderObserver.disconnect();
            observeDividers();
        });
        loaderObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    /* -----------------------------------------------
       MICROSOFT CLARITY TRACKING — anonymous only.
       Section views fire once per section after it is
       at least half visible for 1 second. No email,
       name or form value is ever sent to Clarity.
    ----------------------------------------------- */
    function initClarityTracking() {
        try {
            if (typeof window.clarity !== 'function') return;

            function track(name) {
                try { window.clarity('event', name); } catch (e) {}
            }

            var seen = {};
            var sections = ['about', 'experience', 'projects', 'vibe-labs', 'gallery', 'skills', 'achievements', 'education', 'resume', 'contact'];

            if ('IntersectionObserver' in window) {
                var timers = {};
                var observer = new IntersectionObserver(function(entries) {
                    entries.forEach(function(entry) {
                        var id = entry.target.dataset.sectionView || entry.target.id;
                        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
                            if (!timers[id]) {
                                timers[id] = setTimeout(function() {
                                    timers[id] = null;
                                    if (!seen[id]) {
                                        seen[id] = true;
                                        track('section_view_' + id.replace(/-/g, '_'));
                                    }
                                }, 1000);
                            }
                        } else if (timers[id]) {
                            clearTimeout(timers[id]);
                            timers[id] = null;
                        }
                    });
                }, { threshold: 0.5 });
                sections.forEach(function(id) {
                    var el = document.getElementById(id);
                    // A section taller than the screen can mark the part that stands for it.
                    if (el) observer.observe(el.querySelector('[data-section-view]') || el);
                });
            }

            document.querySelectorAll('a[href*="nishant_resume.pdf"]').forEach(function(a) {
                a.addEventListener('click', function() { track('resume_download'); });
            });
            document.querySelectorAll('a[href^="mailto:"]').forEach(function(a) {
                a.addEventListener('click', function() { track('email_click'); });
            });

            var form = document.getElementById('subscribe-form');
            if (form) {
                form.addEventListener('submit', function() {
                    var input = form.querySelector('.memail');
                    if (input && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
                        track('subscribe_submit');
                    }
                });
            }
        } catch (e) {}
    }

    /* -----------------------------------------------
       ACHIEVEMENTS
       Laptop: the mountain scene stays locked on screen while the scroll climbs it, win by win.
       Phone and tablet: a dotted trail winds down the page from win to win.
       In both, a stop raises its flag and shows its card only once the trail reaches it.
    ----------------------------------------------- */
    function initAchievementJourney() {
        const section = document.getElementById('achievements');
        const grid = section?.querySelector('.achievements-grid');
        const cards = grid ? Array.from(grid.querySelectorAll('.achievement-card')) : [];
        if (!cards.length) return;
        const stage = section.querySelector('.achievements-stage');
        const landscape = grid.parentElement;
        const wide = window.matchMedia('(min-width: 1181px)');
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
        const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
        const svg = (tag, attrs = {}, html = '') => {
            const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
            Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
            el.innerHTML = html;
            return el;
        };

        cards.sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
        cards.forEach(card => {
            const year = document.createElement('span');
            year.className = 'achievement-year';
            year.textContent = card.dataset.year || card.textContent.match(/20\d{2}/)?.[0] || 'Highlight';
            card.querySelector('.achievement-top').append(year);
            grid.appendChild(card);
        });

        /* ---------- Flags ---------- */
        const INK = '#151616';
        const medal = number => `
            <path d="M5 .5h5l3.400 8-4.400 2z" fill="${INK}"/><path d="M19 .5h-5l-3.400 8 4.400 2z" fill="${INK}"/>
            <circle cx="12" cy="15.200" r="7.600" fill="#fff" stroke="${INK}" stroke-width="1.800"/>
            <path d="${number}" fill="none" stroke="${INK}" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/>`;
        const AWARDS = {
            gold: medal('M10.600 13.100l1.800-1.300v6.800'),
            bronze: medal('M10 12h4l-2.200 2.600c1.500 0 2.400.700 2.400 1.900 0 1.300-1 2.100-2.400 2.100-1 0-1.700-.300-2.200-1'),
            trophy: `
                <path d="M6.500 4.600H2.800c0 4.200 1.800 6.300 5.100 6.600M17.500 4.600h3.700c0 4.200-1.800 6.300-5.100 6.600" fill="none" stroke="${INK}" stroke-width="2"/>
                <path d="M6 1.800h12v7a6 6 0 0 1-12 0zM10.600 14h2.800v4h-2.800zM7.300 17.600h9.400l.900 4.400H6.400z" fill="${INK}"/>
                <path d="M9 4.300v4.200" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/>`,
            bounty: `
                <circle cx="12" cy="12" r="10" fill="#fff" stroke="${INK}" stroke-width="1.900"/>
                <path d="M14.900 9.200c-.400-1.100-1.500-1.700-2.900-1.700-1.600 0-2.900.800-2.900 2.200 0 3.100 6 1.500 6 4.600 0 1.500-1.400 2.300-3.100 2.300-1.500 0-2.700-.700-3.100-1.900M12 5.600v12.800" fill="none" stroke="${INK}" stroke-width="1.900" stroke-linecap="round"/>`,
            star: `<path d="M12 1.500l3 7 7.600.600-5.800 5 1.800 7.400L12 17.500l-6.600 4 1.800-7.400-5.800-5 7.600-.600z" fill="${INK}"/>`,
        };

        const createFlag = (award, big, index) => {
            const size = big ? { pole: 128, width: 106, height: 66, icon: 42, line: 5.5 } : { pole: 66, width: 52, height: 37, icon: 27, line: 3.5 };
            const el = svg('svg', { class: 'victory-flag', 'aria-hidden': 'true' }, `
                <ellipse rx="${size.pole * .11}" ry="${size.pole * .034}" fill="${INK}" opacity=".2"/>
                <path class="victory-cloth" stroke="${INK}" stroke-width="${big ? 3 : 2}" stroke-linejoin="round"/><g>${AWARDS[award] || AWARDS.trophy}</g>
                <path stroke="${INK}" stroke-width="${size.line}" stroke-linecap="round"/><circle r="${size.line * .95}" fill="${INK}"/>`);
            const [, cloth, icon, pole, knob] = el.children;
            const flag = { el, x: 0, y: 0, side: 1, up: false, raised: 0 };
            flag.place = (x, y, side = 1) => {
                Object.assign(flag, { x, y, side });
                el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            };
            flag.draw = clock => {
                const rise = clamp(flag.raised * 1.9), open = clamp(flag.raised * 1.8 - .8);
                el.style.visibility = rise ? 'visible' : 'hidden';
                if (!rise) return;
                const top = -size.pole * rise, reach = size.width * open, time = clock + index * 1.37;
                // The wave is still at the pole and grows towards the free end, like cloth in wind.
                const lift = p => (Math.sin(time * 4.400 - p * 5) + Math.sin(time * 2.300 - p * 3) * .45) * size.height * .14 * p;
                const at = (p, y) => `${(flag.side * (1 + reach * p)).toFixed(1)} ${(top + 2 + y + lift(p)).toFixed(1)}`;
                const upper = [], lower = [], steps = big ? 16 : 9;
                for (let i = 0; i <= steps; i++) {
                    upper.push(at(i / steps, 0));
                    lower.unshift(at(i / steps, size.height));
                }
                cloth.setAttribute('d', `M${upper.join('L')}L${at(.84, size.height / 2)}L${lower.join('L')}Z`);
                pole.setAttribute('d', `M0 0V${top.toFixed(1)}`);
                knob.setAttribute('cy', top.toFixed(1));
                const scale = size.icon / 24 * open, tilt = flag.side * (lift(.6) - lift(.2)) / (size.width * .4) * 50;
                icon.setAttribute('transform', `translate(${(flag.side * (1 + reach * .43)).toFixed(1)} ${(top + 2 + size.height / 2 + lift(.43)).toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${scale.toFixed(3)}) translate(-12 -12)`);
            };
            return flag;
        };

        const trail = svg('svg', { class: 'victory-trail', 'aria-hidden': 'true' });
        const smallFlags = cards.map((card, index) => createFlag(card.dataset.award, false, index));
        const summitFlag = createFlag(cards[cards.length - 1].dataset.award, true, 3);
        const finishFlag = createFlag('star', true, 5);
        grid.append(trail, ...smallFlags.map(flag => flag.el), summitFlag.el, finishFlag.el);

        /* ---------- State shared by both layouts ---------- */
        const count = cards.length;
        let scene = null, signature = '';
        let flags = [], nodes = [], links = [], dots = [], tip = null, livePath = null;
        let stops = [];            // where each win sits, in the grid's own pixels
        let marks = [];            // phone: [page y, trail length] at each stop
        let points = [], total = 0, lit = 0;
        let pinTop = 0, travel = 1;
        let current = 0, clock = 0, last = 0, frame = 0, inView = false;

        const addStops = () => {
            nodes = stops.map(([x, y]) => svg('circle', { class: 'victory-node', cx: x, cy: y, r: 6.5 }));
            tip = svg('circle', { class: 'victory-tip', r: 6 });
            trail.append(...links, ...nodes, tip);
        };

        /* ---------- Laptop: the locked mountain ---------- */
        const LEAD = .4, TAIL = .8, SCROLL_PER_WIN = 240;
        const layoutScene = () => {
            const width = section.clientWidth;
            const navHeight = document.querySelector('.navbar')?.offsetHeight || 68;
            const room = window.innerHeight - navHeight;
            const header = landscape.offsetTop;
            const summit = width * .2914;                      // the peak's height above the image's foot
            const natural = Math.max(width / 2.7, summit + 142);
            // Lock with the title in view if the mountain fits below it (a little flatter if need be), else from the stats down.
            const withTitle = room - header >= summit * .86 + 142;
            const hidden = withTitle ? 0 : section.querySelector('.achievements-summary').offsetTop - 14;
            const height = Math.min(room - header + hidden, natural * 1.2);
            const squash = clamp((height - 142) / summit, .6, 1);
            landscape.style.height = `${height}px`;
            landscape.style.setProperty('--mountain-height', `${width / 3 * squash}px`);

            const cardWidth = cards[0].offsetWidth;
            stops = cards.map((card, index) => {
                const progress = count === 1 ? 1 : index / (count - 1), last = index === count - 1;
                const x = width * (last ? .8764 : .08 + progress * .8);
                const rise = last ? .7857 : (195 + progress * 320 + (index % 2 ? -34 : 12)) / 700;
                const y = height - rise * width / 2.7 * squash;
                const below = last || index % 2 === 1;
                const cardX = last ? Math.min(x + cardWidth * .35, width - cardWidth / 2 - 16) : x;
                // The card before the summit drops below the summit's own card.
                const drop = index === count - 2 ? Math.max(y + 30, height - .7857 * width / 2.7 * squash + 40 + cards[count - 1].offsetHeight) : y + 30;
                const top = below ? Math.min(drop, height - card.offsetHeight - 6) : Math.max(4, y - 80 - card.offsetHeight);
                card.style.left = `${cardX}px`;
                card.style.top = `${top}px`;
                card.classList.toggle('is-below', below);
                return [x, y, below ? top : y - 80];
            });
            flags = smallFlags.slice(0, -1).concat(summitFlag);
            // The stop before the summit flies its flag the other way, clear of the summit card; on tight screens so does its neighbour.
            const turned = index => index === count - 2 || (index === count - 3 && stops[count - 2][0] - stops[index][0] < 114);
            flags.forEach((flag, index) => flag.place(stops[index][0], stops[index][1] - 5, count > 3 && turned(index) ? -1 : 1));

            const start = [-12, stops[0][1] + 10];
            const route = [start, ...stops].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
            livePath = svg('path', { class: 'victory-route' });
            links = stops.map(([x, y, end]) => svg('path', { class: 'victory-link', d: `M${x} ${y}V${end}` }));
            trail.replaceChildren(svg('path', { class: 'victory-route is-ahead', d: `M${route}` }), livePath);
            points = [start, ...stops];
            addStops();

            travel = (count - 1 + LEAD + TAIL) * SCROLL_PER_WIN;
            pinTop = navHeight - hidden;
            // Kept on the section: the intro clears inline styles from the stage itself.
            section.style.setProperty('--pin', `${pinTop}px`);
        };
        const paintScene = () => {
            const step = clamp(current, 0, count);             // 0 = trail start, 1 = first win, count = summit
            const from = Math.min(count - 1, Math.floor(step)), mix = step - from;
            const [a, b] = [points[from], points[from + 1]];
            const x = a[0] + (b[0] - a[0]) * mix, y = a[1] + (b[1] - a[1]) * mix;
            livePath.setAttribute('d', `M${points.slice(0, from + 1).map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}L${x.toFixed(1)} ${y.toFixed(1)}`);
            return [x, y, step > .02 && step < count - .02, index => step >= index + .995];
        };

        /* ---------- Phone and tablet: the winding trail ---------- */
        const DOT_GAP = 12;
        // Uneven on purpose, but the same on every visit: [extra gap above, swing, height on the card, lean, crossing point].
        const BENDS = [
            [0, .3, 4, .5, .1], [6, .75, 10, .15, -.8], [30, .85, -4, .3, .5], [0, .25, 12, .6, .9], [18, .5, 2, .2, -.4], [38, .95, 8, .45, -.9],
            [4, .15, -2, .55, .6], [24, .6, 12, .1, .2], [10, 1, 0, .35, -.7], [34, .35, 6, .5, .8], [12, .7, 4, .25, -.2],
        ];
        const layoutTrail = () => {
            cards.forEach((card, index) => {
                card.style.left = card.style.top = '';
                card.classList.toggle('is-right', index % 2 === 1);
                card.style.setProperty('--gap', `${BENDS[index % BENDS.length][0]}px`);
            });
            const width = grid.clientWidth;
            // Every stop sits beside its card, some close to it and some far out, always leaving room for the flag.
            stops = cards.map((card, index) => {
                const [, swing, drop] = BENDS[index % BENDS.length], left = index % 2 === 0;
                const edge = left ? card.offsetLeft + card.offsetWidth : card.offsetLeft;
                const open = left ? width - edge : edge, near = open * .24, far = Math.max(near, Math.min(open * .72, open - 60));
                const out = near + (far - near) * swing;
                return [left ? edge + out : edge - out, card.offsetTop + card.offsetHeight / 2 + drop, edge];
            });
            const lastCard = cards[count - 1], fromRight = count % 2 === 1;
            const end = [width * (fromRight ? .4 : .6), lastCard.offsetTop + lastCard.offsetHeight + 158];

            flags = smallFlags.concat(finishFlag);
            smallFlags.forEach((flag, index) => flag.place(stops[index][0], stops[index][1] - 5, index % 2 ? -1 : 1));
            finishFlag.place(end[0], end[1], fromRight ? -1 : 1);

            // Soft curves only: each anchor is [x, y, heading x, heading y, stop?], round the bend at a stop, then across the gap.
            const anchors = [[width / 2, 0, .25, 1]];
            stops.forEach(([x, y], index) => {
                const [, , , lean, cross] = BENDS[index % BENDS.length], side = index % 2 ? -1 : 1;
                anchors.push([x, y, side * lean, 1, true]);
                if (index === count - 1) return;
                const bottom = cards[index].offsetTop + cards[index].offsetHeight;
                anchors.push([width / 2 + cross * width * .05, (bottom + cards[index + 1].offsetTop) / 2, -side, .3 + lean * .3]);
            });
            anchors.push([...end, fromRight ? -1 : 1, .12, true]);

            marks = [[0, 0]];
            points = [];
            total = 0;
            let [px, py] = anchors[0];
            for (let i = 1; i < anchors.length; i++) {
                const [x0, y0, hx0, hy0] = anchors[i - 1], [x1, y1, hx1, hy1, stop] = anchors[i];
                const pull = Math.hypot(x1 - x0, y1 - y0) * .4, k0 = pull / Math.hypot(hx0, hy0), k1 = pull / Math.hypot(hx1, hy1);
                // Walk the curve in small steps and drop a point every 2px, so scroll maps evenly to distance.
                for (let n = 1; n <= 40; n++) {
                    const t = n / 40, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
                    const x = a * x0 + b * (x0 + hx0 * k0) + c * (x1 - hx1 * k1) + d * x1;
                    const y = a * y0 + b * (y0 + hy0 * k0) + c * (y1 - hy1 * k1) + d * y1;
                    const leg = Math.hypot(x - px, y - py);
                    for (let s = points.length * 2 - total; s < leg; s += 2) points.push([px + (x - px) * s / leg, py + (y - py) * s / leg]);
                    total += leg;
                    [px, py] = [x, y];
                }
                if (stop) marks.push([y1, total]);
            }
            points.push(end);
            dots = [];
            for (let d = DOT_GAP / 2; d < total - 6; d += DOT_GAP) {
                const [x, y] = pointAt(d);
                dots.push(svg('circle', { class: 'victory-dot', cx: x.toFixed(1), cy: y.toFixed(1), r: 2.8 }));
            }
            lit = 0;
            links = stops.map(([x, y, edge]) => svg('path', { class: 'victory-link', d: `M${x} ${y}H${edge}` }));
            trail.replaceChildren(...dots);
            addStops();
            landscape.style.height = '';
        };
        const pointAt = length => points[clamp(Math.round(length / 2), 0, points.length - 1)];
        // Each leg takes the same scroll as the distance between its two stops.
        const lengthAt = y => {
            for (let i = 1; i < marks.length; i++) {
                if (y < marks[i][0]) {
                    const [y0, l0] = marks[i - 1], [y1, l1] = marks[i];
                    return l0 + clamp((y - y0) / (y1 - y0)) * (l1 - l0);
                }
            }
            return total;
        };
        const paintTrail = () => {
            const reach = clamp(Math.round(current / DOT_GAP), 0, dots.length);
            for (; lit < reach; lit++) dots[lit].classList.add('is-lit');
            for (; lit > reach; lit--) dots[lit - 1].classList.remove('is-lit');
            return [...pointAt(current), current > 4 && current < total - 4, index => current >= marks[index + 1][1] - 1];
        };

        /* ---------- Drawing ---------- */
        const render = step => {
            const [x, y, moving, reached] = scene ? paintScene() : paintTrail();
            tip.setAttribute('cx', x.toFixed(1));
            tip.setAttribute('cy', y.toFixed(1));
            tip.style.opacity = moving && !calm.matches ? 1 : 0;
            const top = grid.getBoundingClientRect().top;
            let busy = false;
            flags.forEach((flag, index) => {
                const up = reached(index);
                if (index < count) {
                    nodes[index].classList.toggle('is-lit', up);
                    links[index].classList.toggle('is-lit', up);
                    cards[index].classList.toggle('is-reached', up);
                }
                flag.up = up;
                const before = flag.raised;
                flag.raised = calm.matches ? 1 : clamp(before + (up ? step / .8 : -step / .35));
                busy ||= flag.raised !== before;
                const seen = top + flag.y > -40 && top + flag.y - 170 < window.innerHeight;
                if (flag.raised !== before || seen) flag.draw(clock);
            });
            return busy;
        };
        const tick = now => {
            // A frame can be stamped slightly before wake() ran, so never let time run backwards.
            const step = clamp((now - last) / 1000, 0, .25);
            last = now;
            clock += step;
            const target = scene
                ? clamp((pinTop - section.getBoundingClientRect().top) / travel) * (count - 1 + LEAD + TAIL) + 1 - LEAD
                : lengthAt(window.innerHeight * .7 - grid.getBoundingClientRect().top);
            // Softer than the page's own smooth scroll, so the trail strolls after it instead of darting.
            current += (target - current) * (1 - Math.exp(-step * 3.2));
            if (Math.abs(target - current) < (scene ? .003 : .5)) current = target;
            const busy = render(step);
            frame = current !== target || busy || inView ? requestAnimationFrame(tick) : 0;
        };
        const wake = () => {
            if (frame || calm.matches) return;
            last = performance.now();
            frame = requestAnimationFrame(tick);
        };

        const layout = () => {
            if (!section.clientWidth) return;
            // Phones change height whenever the address bar hides, which must not rebuild the trail.
            const next = [section.clientWidth, wide.matches && window.innerHeight, calm.matches, ...cards.map(card => card.offsetHeight)].join();
            if (next === signature) return;
            const swapped = scene !== wide.matches;
            scene = wide.matches;
            const lockedBefore = section.style.getPropertyValue('--lock');
            section.classList.toggle('is-scene', scene);
            section.classList.toggle('is-trail', !scene);
            section.classList.toggle('is-still', calm.matches);
            if (swapped) {
                current = 0;
                cards.forEach(card => card.classList.remove('is-reached'));
                [...smallFlags, summitFlag, finishFlag].forEach(flag => { flag.raised = 0; flag.draw(0); });
            }
            if (scene) layoutScene(); else layoutTrail();
            section.style.setProperty('--lock', scene && !calm.matches ? `${Math.round(travel)}px` : '0px');
            signature = [section.clientWidth, wide.matches && window.innerHeight, calm.matches, ...cards.map(card => card.offsetHeight)].join();
            if (calm.matches) current = scene ? count : total;
            render(0);
            if (lockedBefore !== section.style.getPropertyValue('--lock') && window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
            wake();
        };

        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('resize', layout);
        calm.addEventListener('change', layout);
        if ('ResizeObserver' in window) {
            const sizes = new ResizeObserver(layout);
            [landscape, ...cards].forEach(el => sizes.observe(el));
        }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries => {
                inView = entries[entries.length - 1].isIntersecting;
                if (inView) wake();
            }).observe(landscape);
        }
        layout();

        // The mountain rises the first time it comes into view, once the intro loader is gone.
        const checkReveal = () => {
            if (document.body.classList.contains('intro-loading')) return;
            const rect = landscape.getBoundingClientRect();
            if (rect.top > window.innerHeight * .72 || rect.bottom < window.innerHeight * .25) return;
            landscape.classList.add('is-visible');
            window.removeEventListener('scroll', checkReveal);
            window.removeEventListener('resize', checkReveal);
            loader.disconnect();
        };
        const loader = new MutationObserver(checkReveal);
        loader.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('scroll', checkReveal, { passive: true });
        window.addEventListener('resize', checkReveal);
        checkReveal();
    }

    initAchievementJourney();
    initIntroLoader();
    initVibeLabs();
    initCardEffects();
    initVideoLightbox();
    initFooterSubscribe();
    initCyclistTextReveal();
    initCountUp();
    initJourneyTimeline();
    initSectionTitleSeparators();
    initClarityTracking();

} catch (err) {
    console.error('Portfolio script error:', err);
}
