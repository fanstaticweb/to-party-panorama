document.addEventListener('DOMContentLoaded', () => {
  // --- NAVBAR SCROLL & HAMBURGER MENÜ VÉGREHAJTÁS ---
  const header = document.querySelector('.site-header');
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const navLinksWrapper = document.getElementById('navLinksWrapper');
  const navLinks = document.getElementById('navLinks');

  // Sticky header gördüléskor
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Mobil menü háttér-overlay létrehozása dinamikusan
  let menuOverlay = document.querySelector('.menu-overlay');
  if (!menuOverlay) {
    menuOverlay = document.createElement('div');
    menuOverlay.className = 'menu-overlay';
    if (header) {
      header.appendChild(menuOverlay);
    } else {
      document.body.appendChild(menuOverlay);
    }
  }

  // Mobil menü nyitás / zárás
  if (hamburgerBtn && navLinksWrapper) {
    const toggleMenu = () => {
      const isActive = hamburgerBtn.classList.toggle('active');
      navLinksWrapper.classList.toggle('active');
      menuOverlay.classList.toggle('active');
      hamburgerBtn.setAttribute('aria-expanded', isActive ? 'true' : 'false');
    };

    const closeMenu = () => {
      hamburgerBtn.classList.remove('active');
      navLinksWrapper.classList.remove('active');
      menuOverlay.classList.remove('active');
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    };

    hamburgerBtn.addEventListener('click', toggleMenu);
    menuOverlay.addEventListener('click', closeMenu);

    // Kattintásra bezárás a menüpontokon
    navLinksWrapper.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });
  }

  // --- SZOBAKÁRTYÁK FOGLALÁS GOMBJAI ---
  // Ha a kártyán lévő gombra kattintanak, állítsa be az aktív szobát, majd görgessen az űrlaphoz
  const roomButtons = document.querySelectorAll('.btn-room');
  const barRoom = document.getElementById('barRoom');
  const mainRoom = document.getElementById('mainRoom');

  roomButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const targetRoom = btn.getAttribute('data-room');
      if (targetRoom) {
        if (mainRoom) {
          mainRoom.value = targetRoom;
          // Trigger a change event to update the other room selector and load dates
          mainRoom.dispatchEvent(new Event('change'));
        }
      }
    });
  });

  // --- GOOGLE APPS SCRIPT & NAPTÁR INTEGRÁCIÓ ---
  // Eredeti Apps Script URL a 4. sablonhoz (változatlanul hagyva)
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwDfLFSQPj50NUC8s3r_k6DEeVFelbODe3yewzU5r_EryiVUDYuOmL_TMHGfxsi4UFr/exec';

  let barPicker = null;
  let mainPicker = null;

  // FLATPICKR NAPTÁRAK INICIALIZÁLÁSA
  const flatpickrConfig = {
    mode: "range",
    locale: "hu",
    dateFormat: "Y-m-d",
    minDate: "today",
    showMonths: 1,
    // Megakadályozza az alapértelmezett mobil naptár megjelenítését, hogy a testreszabott stílus érvényesüljön
    disableMobile: "true"
  };

  // 1. Felső Booking Bar Naptár
  barPicker = flatpickr("#barDateRange", {
    ...flatpickrConfig,
    onChange: function(selectedDates, dateStr, instance) {
      if (mainPicker) mainPicker.setDate(selectedDates, false);
      updateHiddenCheckInputs(selectedDates, instance);
    }
  });

  // 2. Alsó Részletes Form Naptár
  mainPicker = flatpickr("#mainDateRange", {
    ...flatpickrConfig,
    onChange: function(selectedDates, dateStr, instance) {
      if (barPicker) barPicker.setDate(selectedDates, false);
      updateHiddenCheckInputs(selectedDates, instance);
    }
  });

  // Rejtett checkIn és checkOut mezők frissítése
  function updateHiddenCheckInputs(selectedDates, instance) {
    const checkInInput = document.getElementById('checkIn');
    const checkOutInput = document.getElementById('checkOut');

    if (selectedDates.length === 2 && checkInInput && checkOutInput) {
      checkInInput.value = instance.formatDate(selectedDates[0], "Y-m-d");
      checkOutInput.value = instance.formatDate(selectedDates[1], "Y-m-d");
    } else if (checkInInput && checkOutInput) {
      checkInInput.value = '';
      checkOutInput.value = '';
    }
  }

  // SZOBA VÁLASZTÓK SZINKRONIZÁLÁSA (Fent <-> Lent)
  if (barRoom && mainRoom) {
    barRoom.addEventListener('change', (e) => {
      mainRoom.value = e.target.value;
      loadDisabledDates(e.target.value);
    });

    mainRoom.addEventListener('change', (e) => {
      barRoom.value = e.target.value;
      loadDisabledDates(e.target.value);
    });
  }

  // GÖRGETÉS AZ ALSÓ ŰRLAPHOZ A BOOKING BAR-BÓL
  const barSubmitBtn = document.getElementById('barSubmitBtn');
  if (barSubmitBtn) {
    barSubmitBtn.addEventListener('click', () => {
      const detailedFormSection = document.getElementById('detailedFormSection');
      if (detailedFormSection) {
        detailedFormSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // FOGLALÁSOK LEKÉRÉSE A GOOGLE SHEETBŐL
  async function loadDisabledDates(roomID) {
    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes('IDE_JÖN') || !roomID) return;

    try {
      const res = await fetch(`${APPS_SCRIPT_URL}?room=${encodeURIComponent(roomID)}`);
      if (!res.ok) throw new Error(`HTTP hiba: ${res.status}`);

      const data = await res.json();

      if (Array.isArray(data)) {
        const disabledDates = data.map(b => ({
          from: b.from,
          to: b.to
        }));

        if (barPicker) barPicker.set('disable', disabledDates);
        if (mainPicker) mainPicker.set('disable', disabledDates);
      }
    } catch (err) {
      console.warn("Nem sikerült a foglalt napok lekérése:", err);
    }
  }

  // FORM ELKÜLDÉSE (Eredeti logika megtartásával)
  const form = document.getElementById('bookingForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const checkInVal = document.getElementById('checkIn').value;
      const checkOutVal = document.getElementById('checkOut').value;

      if (!checkInVal || !checkOutVal) {
        alert("Kérjük, válaszd ki a tartózkodás dátumát is a naptárban!");
        return;
      }

      const submitBtn = document.getElementById('submitBtn');
      submitBtn.disabled = true;
      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span>Küldés folyamatban...</span> <i class="fas fa-spinner fa-spin"></i>';

      const formData = new FormData(form);
      const jsonPayload = Object.fromEntries(formData.entries());

      let isGoogleSuccess = false;

      // Beküldés Google Sheets-be
      try {
        await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(jsonPayload)
        });
        isGoogleSuccess = true;
      } catch (googleErr) {
        console.error("Google Apps Script küldési hiba:", googleErr);
      }

      // Beküldés Netlify-re, ha a protokoll megfelelő
      if (window.location.protocol.startsWith('http')) {
        try {
          await fetch("/", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams(formData).toString(),
          });
        } catch (netlifyErr) {
          console.warn("Netlify küldési figyelmeztetés:", netlifyErr);
        }
      }

      if (isGoogleSuccess) {
        alert("Köszönjük! Foglalási igényét sikeresen rögzítettük, munkatársunk hamarosan felveszi Önnel a kapcsolatot.");
        form.reset();
        if (barPicker) barPicker.clear();
        if (mainPicker) mainPicker.clear();

        const activeRoom = mainRoom ? mainRoom.value : (barRoom ? barRoom.value : null);
        if (activeRoom) loadDisabledDates(activeRoom);
      } else {
        alert("Hiba történt a küldés során. Kérjük, próbálja meg újra, vagy vegye fel velünk a kapcsolatot telefonon!");
      }

      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    });
  }

  // Kezdő szoba lekérése és naptár-letiltások betöltése
  const initialRoom = barRoom ? barRoom.value : (mainRoom ? mainRoom.value : null);
  if (initialRoom) {
    loadDisabledDates(initialRoom);
  }
});