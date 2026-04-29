/* ==========================================================================
   Salón Šarm — Premium Interactions
   taste-skill: IntersectionObserver for reveals (NEVER window.scroll),
   spring-feel transitions, stagger children
   ========================================================================== */

(function () {
    'use strict';

    // ---------- Navigation scroll state ----------
    const nav = document.getElementById('nav');
    const navToggle = document.getElementById('navToggle');
    const mobileMenu = document.getElementById('mobileMenu');

    let lastScroll = 0;

    function handleNavScroll() {
        const y = window.scrollY;
        if (y > 40) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
        lastScroll = y;
    }

    // ---------- Scroll-driven video: pre-extracted frames to canvas ----------
    var scrollVideoSection = document.querySelector('.scroll-video');
    var scrollCanvas = document.getElementById('scrollCanvas');
    var scrollVideoSrc = document.getElementById('scrollVideoSrc');
    var scrollPanels = document.querySelectorAll('.scroll-text-panel');
    var frames = [];
    var framesReady = false;
    var TOTAL_FRAMES = 50;
    var lastFrameIndex = -1;
    var ctx = scrollCanvas ? scrollCanvas.getContext('2d') : null;

    function extractFrames() {
        if (!scrollVideoSrc || !ctx) return;

        var duration = scrollVideoSrc.duration;
        var w = scrollVideoSrc.videoWidth;
        var h = scrollVideoSrc.videoHeight;

        // Use viewport-filling size for the canvas (cover behavior)
        var viewW = scrollCanvas.parentElement.offsetWidth;
        var viewH = scrollCanvas.parentElement.offsetHeight;
        var videoRatio = w / h;
        var viewRatio = viewW / viewH;
        var cw, ch;
        if (videoRatio > viewRatio) {
            // Video is wider — match height, crop sides
            ch = Math.min(viewH, 720);
            cw = Math.round(ch * videoRatio);
        } else {
            // Video is taller — match width, crop top/bottom
            cw = Math.min(viewW, 1280);
            ch = Math.round(cw / videoRatio);
        }
        scrollCanvas.width = cw;
        scrollCanvas.height = ch;

        var frameIndex = 0;
        var interval = duration / TOTAL_FRAMES;

        function onSeeked() {
            // Draw current frame to canvas, grab ImageData, store it
            ctx.drawImage(scrollVideoSrc, 0, 0, cw, ch);
            frames.push(ctx.getImageData(0, 0, cw, ch));

            frameIndex++;
            if (frameIndex >= TOTAL_FRAMES) {
                // Done extracting
                scrollVideoSrc.removeEventListener('seeked', onSeeked);
                framesReady = true;
                // Paint first frame
                ctx.putImageData(frames[0], 0, 0);
                handleScrollVideo();
                return;
            }
            scrollVideoSrc.currentTime = frameIndex * interval;
        }

        scrollVideoSrc.addEventListener('seeked', onSeeked);
        // Kick off first seek
        scrollVideoSrc.currentTime = 0;
    }

    function handleScrollVideo() {
        if (!scrollVideoSection) return;

        var rect = scrollVideoSection.getBoundingClientRect();
        var sectionHeight = scrollVideoSection.offsetHeight - window.innerHeight;
        var progress = Math.max(0, Math.min(1, -rect.top / sectionHeight));

        if (framesReady && frames.length > 0) {
            var idx = Math.min(Math.floor(progress * frames.length), frames.length - 1);
            if (idx !== lastFrameIndex) {
                ctx.putImageData(frames[idx], 0, 0);
                lastFrameIndex = idx;
            }
        }

        // Text panels — accumulate: once they appear, they stay
        scrollPanels.forEach(function (panel) {
            var appear = parseFloat(panel.getAttribute('data-appear'));
            if (progress >= appear) {
                panel.classList.add('active');
            }
            // Reset all when scrolled back to top
            if (progress < 0.02) {
                panel.classList.remove('active');
            }
        });
    }

    if (scrollVideoSrc) {
        scrollVideoSrc.preload = 'auto';
        scrollVideoSrc.addEventListener('loadeddata', function () {
            extractFrames();
        });
        // Fallback if already loaded
        if (scrollVideoSrc.readyState >= 2) {
            extractFrames();
        }
    }

    function handleScroll() {
        handleNavScroll();
        handleScrollVideo();
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleNavScroll();

    // ---------- Mobile menu toggle ----------
    navToggle.addEventListener('click', function () {
        navToggle.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
    });

    // Close mobile menu on link click
    document.querySelectorAll('.mobile-link').forEach(function (link) {
        link.addEventListener('click', function () {
            navToggle.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });

    // ---------- Scroll Reveal (IntersectionObserver — taste-skill approved) ----------
    var revealElements = document.querySelectorAll('[data-reveal]');

    if ('IntersectionObserver' in window) {
        var revealObserver = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('revealed');
                        revealObserver.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: '0px 0px -40px 0px',
            }
        );

        revealElements.forEach(function (el) {
            revealObserver.observe(el);
        });
    } else {
        // Fallback: show everything
        revealElements.forEach(function (el) {
            el.classList.add('revealed');
        });
    }

    // ---------- Pricing Tabs ----------
    var pricingTabs = document.querySelectorAll('.pricing-tab');
    var pricingPanels = document.querySelectorAll('.pricing-panel');

    pricingTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var target = tab.getAttribute('data-tab');

            // Update active tab
            pricingTabs.forEach(function (t) {
                t.classList.remove('active');
            });
            tab.classList.add('active');

            // Update active panel
            pricingPanels.forEach(function (panel) {
                panel.classList.remove('active');
            });

            var targetPanel = document.getElementById('panel-' + target);
            if (targetPanel) {
                targetPanel.classList.add('active');

                // Re-trigger reveal animations for price items
                targetPanel.querySelectorAll('[data-reveal]').forEach(function (el) {
                    el.classList.remove('revealed');
                    void el.offsetWidth; // force reflow
                    el.classList.add('revealed');
                });
            }
        });
    });

    // ---------- Contact Form (basic UX feedback) ----------
    var contactForm = document.getElementById('contactForm');

    if (contactForm) {
        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();

            var submitBtn = contactForm.querySelector('button[type="submit"]');
            var originalContent = submitBtn.innerHTML;

            // Show success state
            submitBtn.innerHTML = '<span>Odoslané</span><i class="ph ph-check-circle"></i>';
            submitBtn.style.background = '#2d7a4f';
            submitBtn.disabled = true;

            // Reset after 3s
            setTimeout(function () {
                submitBtn.innerHTML = originalContent;
                submitBtn.style.background = '';
                submitBtn.disabled = false;
                contactForm.reset();
            }, 3000);
        });
    }

    // ---------- Smooth anchor scroll with offset ----------
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            var target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                var offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
                var top = target.getBoundingClientRect().top + window.scrollY - offset;

                window.scrollTo({
                    top: top,
                    behavior: 'smooth',
                });
            }
        });
    });

    // ---------- Magnetic button effect (taste-skill Section 4) ----------
    // Only on desktop for performance
    if (window.matchMedia('(pointer: fine)').matches) {
        document.querySelectorAll('.btn-primary').forEach(function (btn) {
            btn.addEventListener('mousemove', function (e) {
                var rect = btn.getBoundingClientRect();
                var x = e.clientX - rect.left - rect.width / 2;
                var y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = 'translate(' + x * 0.15 + 'px, ' + y * 0.15 + 'px)';
            });

            btn.addEventListener('mouseleave', function () {
                btn.style.transform = '';
            });
        });
    }

    // ---------- Gallery image click (lightbox placeholder) ----------
    document.querySelectorAll('.gallery-item').forEach(function (item) {
        item.addEventListener('click', function () {
            var img = item.querySelector('img');
            if (img) {
                item.style.transform = 'scale(0.97)';
                setTimeout(function () {
                    item.style.transform = '';
                }, 200);
            }
        });
    });

    // ---------- Kinetic marquee-like effect on section tags ----------
    // Subtle continuous animation for "alive" feel (taste-skill Section 9B)
    var sectionTags = document.querySelectorAll('.section-tag');
    sectionTags.forEach(function (tag) {
        tag.style.display = 'inline-block';
    });

})();
