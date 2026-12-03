const carousel = document.querySelector(".dishes-carousel");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

function setUpCarousel() {
    const track = carousel.querySelector(".dishes-track");
    const slides = Array.from(track.children);
    const detailButtons = slides.map((slide) => slide.querySelector(".dish-open"));
    const dialog = document.querySelector(".dish-dialog");
    const detailTitle = dialog.querySelector("#dish-detail-title");
    const detailPhoto = dialog.querySelector(".dish-detail-photo");
    const detailText = dialog.querySelector(".dish-detail-text");
    const controls = carousel.querySelector(".carousel-controls");
    const picker = carousel.querySelector(".carousel-picker");
    const toggle = carousel.querySelector(".carousel-toggle");
    const count = carousel.querySelector(".carousel-count");
    const announcement = carousel.querySelector(".carousel-announcement");
    let activeIndex = 0;
    let targetIndex = null;
    let playing = !motion.matches;
    let hovered = false;
    let focusPaused = false;
    let visible = false;
    let playbackTimer;
    let settleTimer;
    let detailTrigger;

    const slideNames = slides.map((slide) => slide.querySelector("h3").textContent);
    const pageButtons = slideNames.map((name, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "carousel-page";
        button.setAttribute("aria-label", `Show ${name}`);
        button.addEventListener("click", () => goTo(index, true));
        picker.append(button);
        return button;
    });

    function renderCurrent() {
        pageButtons.forEach((button, index) => {
            if (index === activeIndex) button.setAttribute("aria-current", "true");
            else button.removeAttribute("aria-current");
            detailButtons[index].tabIndex = index === activeIndex ? 0 : -1;
        });
        count.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    }

    function schedulePlayback() {
        window.clearTimeout(playbackTimer);
        if (playing && visible && !hovered && !focusPaused && !document.hidden && !dialog.open) {
            playbackTimer = window.setTimeout(() => goTo(activeIndex + 1), 6500);
        }
    }

    function settleScroll() {
        window.clearTimeout(settleTimer);
        settleTimer = undefined;
        const index = Math.round(track.scrollLeft / track.clientWidth);
        activeIndex = Math.max(0, Math.min(slides.length - 1, index));
        targetIndex = null;
        renderCurrent();
        schedulePlayback();
    }

    function goTo(index, announce = false) {
        const next = (index + slides.length) % slides.length;
        if (announce) announcement.textContent = `${slideNames[next]}, ${next + 1} of ${slides.length}`;
        if (next === (targetIndex ?? activeIndex)) {
            schedulePlayback();
            return;
        }
        window.clearTimeout(playbackTimer);
        targetIndex = next;
        const wrapped = Math.abs(next - activeIndex) === slides.length - 1;
        track.scrollTo({
            left: next * track.clientWidth,
            behavior: motion.matches || wrapped ? "instant" : "smooth",
        });
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(settleScroll, 180);
    }

    function renderPlayback() {
        toggle.textContent = playing ? "Pause" : "Play";
        toggle.setAttribute("aria-label", playing ? "Pause autoplay" : "Start autoplay");
        schedulePlayback();
    }

    carousel.querySelector(".carousel-prev").addEventListener("click", () => goTo((targetIndex ?? activeIndex) - 1, true));
    carousel.querySelector(".carousel-next").addEventListener("click", () => goTo((targetIndex ?? activeIndex) + 1, true));
    detailButtons.forEach((button, index) => {
        button.hidden = false;
        button.addEventListener("click", () => {
            const slide = slides[index];
            const photo = slide.querySelector("img").cloneNode();
            photo.loading = "eager";
            detailTitle.textContent = slideNames[index];
            detailPhoto.replaceChildren(photo);
            detailText.replaceChildren(slide.querySelector("template").content.cloneNode(true));
            detailTrigger = button;
            dialog.showModal();
            dialog.scrollTop = 0;
            schedulePlayback();
        });
    });
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
        detailTrigger?.focus({ preventScroll: true });
        schedulePlayback();
    });
    toggle.addEventListener("click", () => {
        playing = !playing;
        if (playing) focusPaused = false;
        renderPlayback();
    });

    track.addEventListener("scroll", () => {
        window.clearTimeout(playbackTimer);
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(settleScroll, 130);
    }, { passive: true });
    track.addEventListener("scrollend", settleScroll);
    track.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            goTo((targetIndex ?? activeIndex) + direction, true);
        }
    });

    track.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse") return;
        hovered = true;
        schedulePlayback();
    });
    track.addEventListener("pointerleave", () => {
        hovered = false;
        schedulePlayback();
    });
    carousel.addEventListener("focusin", () => {
        focusPaused = true;
        schedulePlayback();
    });
    carousel.addEventListener("focusout", (event) => {
        if (!carousel.contains(event.relatedTarget)) {
            focusPaused = false;
            schedulePlayback();
        }
    });
    document.addEventListener("visibilitychange", schedulePlayback);
    motion.addEventListener("change", () => {
        if (motion.matches) playing = false;
        renderPlayback();
    });

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.intersectionRatio >= 0.4;
            schedulePlayback();
        }, { threshold: 0.4 });
        observer.observe(track);
    } else {
        visible = true;
    }

    renderCurrent();
    renderPlayback();
    controls.hidden = false;
}

function setUpSpiceBean() {
    const bean = document.querySelector(".spice-bean");
    if (!bean) return;
    let frame;

    function paintHeat() {
        frame = undefined;
        const distance = document.documentElement.scrollHeight - window.innerHeight;
        const progress = distance > 0 ? window.scrollY / distance : 0;
        const heat = Math.max(0, Math.min(1, (progress - 0.04) / 0.76));
        bean.style.setProperty("--heat", heat.toFixed(3));
        bean.style.setProperty("--fire", Math.max(0, Math.min(1, (heat - 0.87) / 0.13)).toFixed(3));
        bean.classList.toggle("spice-bean--hot", heat >= 0.88);
    }

    function queuePaint() {
        if (frame === undefined) frame = window.requestAnimationFrame(paintHeat);
    }

    bean.hidden = false;
    paintHeat();
    window.addEventListener("scroll", queuePaint, { passive: true });
    window.addEventListener("resize", queuePaint);
    window.addEventListener("load", queuePaint);
    if ("ResizeObserver" in window) new ResizeObserver(queuePaint).observe(document.body);
}

if (carousel) setUpCarousel();
setUpSpiceBean();
