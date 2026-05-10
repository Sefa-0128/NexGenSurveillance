// Slideshow functionality
const slideshows = document.querySelectorAll('.slideshow');
const defaultOverlayContent = {
  kicker: 'NexGen Surveillance Ltd',
  title: 'Security That Sees Ahead',
  copy: 'CCTV, access control, remote monitoring, and network infrastructure built for homes and businesses.',
};

function getSlideshowInterval(slideshow) {
  const interval = Number.parseInt(slideshow.dataset.interval || '', 10);
  return Number.isFinite(interval) && interval > 0 ? interval : 3000;
}

function setupSlideshowOverlay(slideshow) {
  if (slideshow.querySelector('.slideshow-overlay')) {
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'slideshow-overlay';

  const kicker = document.createElement('p');
  kicker.className = 'slideshow-kicker';
  kicker.textContent = slideshow.dataset.overlayKicker || defaultOverlayContent.kicker;

  const title = document.createElement('h2');
  title.className = 'slideshow-title';
  title.textContent = slideshow.dataset.overlayTitle || defaultOverlayContent.title;

  const copy = document.createElement('p');
  copy.className = 'slideshow-copy';
  copy.textContent = slideshow.dataset.overlayCopy || defaultOverlayContent.copy;

  overlay.appendChild(kicker);
  overlay.appendChild(title);
  overlay.appendChild(copy);
  slideshow.appendChild(overlay);
}

function normalizeActiveSlide(slideshow) {
  const slides = Array.from(slideshow.querySelectorAll('.slide'));
  if (!slides.length) {
    return slides;
  }

  let activeIndex = slides.findIndex((slide) => slide.classList.contains('active'));
  if (activeIndex === -1) {
    activeIndex = 0;
  }

  slides.forEach((slide, index) => {
    slide.classList.toggle('active', index === activeIndex);
  });

  return slides;
}

function advanceSlideshow(slideshow) {
  const slides = Array.from(slideshow.querySelectorAll('.slide'));
  if (slides.length <= 1) {
    return;
  }

  const activeIndex = slides.findIndex((slide) => slide.classList.contains('active'));
  const nextIndex = activeIndex === -1 ? 0 : (activeIndex + 1) % slides.length;

  slides.forEach((slide, index) => {
    slide.classList.toggle('active', index === nextIndex);
  });

  window.setTimeout(() => advanceSlideshow(slideshow), getSlideshowInterval(slideshow));
}

function initializeSlideshows() {
  slideshows.forEach((slideshow) => {
    const slides = normalizeActiveSlide(slideshow);
    setupSlideshowOverlay(slideshow);

    if (slides.length > 1) {
      window.setTimeout(() => advanceSlideshow(slideshow), getSlideshowInterval(slideshow));
    }
  });
}

initializeSlideshows();

// Contact form handling
(() => {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form || !status) {
    return;
  }

  const showStatus = (message, isError = false) => {
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle('is-success', !isError);
    status.classList.toggle('is-error', isError);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    showStatus('Sending your message...', false);
    const formData = new FormData(form);

    fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(() => {
        showStatus('Thank you! I will reply within 24 hours.', false);
        form.reset();
      })
      .catch(() => {
        showStatus('Something went wrong. Try again or email admin@nexgenservillancegh.tech directly.', true);
      });
  });
})();

function toggleMenu() {
  const nav = document.querySelector('nav');
  if (nav) {
    nav.classList.toggle('active');
    const menuToggle = document.querySelector('.menu-toggle');
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', String(nav.classList.contains('active')));
    }

    if (!nav.classList.contains('active')) {
      nav.querySelectorAll('.dropdown.is-open').forEach((dropdown) => {
        dropdown.classList.remove('is-open');
        const dropdownButton = dropdown.querySelector('.dropbtn');
        if (dropdownButton) {
          dropdownButton.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }
}

(() => {
  document.querySelectorAll('.dropbtn').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.dropbtn');
    const activeDropdown = event.target.closest('.dropdown');

    if (button && activeDropdown) {
      event.preventDefault();
      const isOpen = activeDropdown.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(isOpen));

      document.querySelectorAll('.dropdown').forEach((dropdown) => {
        if (dropdown !== activeDropdown) {
          dropdown.classList.remove('is-open');
          const dropdownButton = dropdown.querySelector('.dropbtn');
          if (dropdownButton) {
            dropdownButton.setAttribute('aria-expanded', 'false');
          }
        }
      });
      return;
    }

    if (!activeDropdown) {
      document.querySelectorAll('.dropdown.is-open').forEach((dropdown) => {
        dropdown.classList.remove('is-open');
        const dropdownButton = dropdown.querySelector('.dropbtn');
        if (dropdownButton) {
          dropdownButton.setAttribute('aria-expanded', 'false');
        }
      });
    }
  });
})();

(() => {
  const year = document.getElementById('year');
  if (year) {
    year.textContent = new Date().getFullYear();
  }
})();
