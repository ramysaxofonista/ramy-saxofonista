function togglePlay(button, audioId) {
  const audioElement = document.getElementById(audioId);
  
  document.querySelectorAll('audio').forEach(audio => {
    if (audio !== audioElement) {
      audio.pause();
      const otherBtn = audio.previousElementSibling;
      if (otherBtn && otherBtn.classList.contains('play-btn')) {
        otherBtn.innerHTML = '▶ Escuchar';
        otherBtn.classList.remove('playing');
      }
    }
  });

  if (audioElement.paused) {
    audioElement.play().catch(e => console.log("Agrega el archivo .mp3 correspondiente."));
    button.innerHTML = '⏸ Pausar';
    button.classList.add('playing');
  } else {
    audioElement.pause();
    button.innerHTML = '▶ Escuchar';
    button.classList.remove('playing');
  }
}

function filterSongs() {
  const input = document.getElementById('searchInput').value.toLowerCase();
  const sections = document.querySelectorAll('.genre-section');

  sections.forEach(section => {
    let hasVisibleSongs = false;
    const songItems = section.querySelectorAll('.song-item');

    songItems.forEach(item => {
      const songText = item.querySelector('.song-info').textContent.toLowerCase();
      if (songText.includes(input)) {
        item.style.display = 'flex';
        hasVisibleSongs = true;
      } else {
        item.style.display = 'none';
      }
    });

    if (hasVisibleSongs) {
      section.style.display = 'block';
    } else {
      section.style.display = 'none';
    }
  });
}

// Lógica del "Carrito" / Selección de canciones
const checkboxes = document.querySelectorAll('.song-checkbox');
const songCounter = document.getElementById('songCounter');

// Enlace de WhatsApp (wa.me) con el mensaje prellenado: si el enlace es muy
// largo el navegador o WhatsApp lo recorta, así que las selecciones largas se
// parten en varias partes cortas. El mensaje siempre va codificado con
// encodeURIComponent: sin eso, un "&" o "#" en un título corta el mensaje.
const WHATSAPP_NUMERO = "529811415935";
const MAX_URL_LENGTH = 1800;

// Partes pendientes de enviar cuando la selección se partió en varias
let pendingParts = [];
let totalParts = 0;

function setWhatsappButtonLabel(text) {
  const btn = document.getElementById('whatsappBtn');
  if (!btn) return;
  for (const node of btn.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '') {
      node.textContent = ' ' + text;
      return;
    }
  }
  btn.appendChild(document.createTextNode(' ' + text));
}

function updateWhatsappButton() {
  if (pendingParts.length > 0) {
    const partNumber = totalParts - pendingParts.length + 1;
    setWhatsappButtonLabel('Enviar parte ' + partNumber + ' de ' + totalParts);
  } else {
    setWhatsappButtonLabel('Enviar Selección');
  }
}

function resetPendingParts() {
  pendingParts = [];
  totalParts = 0;
  updateWhatsappButton();
}

checkboxes.forEach(box => {
  box.addEventListener('change', () => {
    const selectedCount = document.querySelectorAll('.song-checkbox:checked').length;
    songCounter.textContent = selectedCount;
    // Si cambia la selección, las partes pendientes ya no valen: empezar de nuevo
    resetPendingParts();
  });
});

// Parte la lista de canciones en partes cuyo enlace no pase de MAX_URL_LENGTH.
// headerFn(part) devuelve el encabezado de cada parte. Devuelve los textos
// ya armados (sin codificar); la codificación se hace al abrir el enlace.
function buildParts(clientName, lines) {
  const baseHeader = `Hola RAMY, soy *${clientName}*. Esta es mi selección de canciones para el evento:`;
  const urlLength = (text) =>
    `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(text)}`.length;

  const countParts = (headerFn) => {
    const parts = [];
    let current = headerFn(1);
    let hasLines = false;
    for (const line of lines) {
      const next = current + '\n' + line;
      if (hasLines && urlLength(next) > MAX_URL_LENGTH) {
        parts.push(current);
        current = headerFn(parts.length + 1) + '\n' + line;
      } else {
        current = next;
        hasLines = true;
      }
    }
    parts.push(current);
    return parts;
  };

  // Primera pasada: contar cuántas partes salen con el encabezado simple
  const plain = countParts(() => baseHeader);
  if (plain.length === 1) return plain;

  // Segunda pasada: numerar las partes ("Parte 1 de N") y repartir de nuevo.
  // El encabezado numerado es un poco más largo, así que se repite hasta que
  // el número de partes se estabiliza.
  let total = plain.length;
  let parts = plain;
  for (let attempt = 0; attempt < 5; attempt++) {
    const numbered = countParts((part) => `${baseHeader} (Parte ${part} de ${total})`);
    parts = numbered;
    if (numbered.length === total) break;
    total = numbered.length;
  }
  return parts;
}

function enviarWhatsApp() {
  const clientName = document.getElementById('clientName').value.trim();
  const selectedCheckboxes = document.querySelectorAll('.song-checkbox:checked');
  
  if (!clientName) {
    alert("Por favor, ingresa tu nombre o el del evento antes de enviar la selección.");
    document.getElementById('clientName').focus();
    return;
  }

  if (selectedCheckboxes.length === 0) {
    alert("Por favor, selecciona al menos una canción.");
    return;
  }

  // Si ya hay partes pendientes de un envío anterior, mandar la siguiente
  if (pendingParts.length === 0) {
    const lines = [];
    let i = 1;
    selectedCheckboxes.forEach(box => {
      lines.push(`${i}. ${box.value}`);
      i++;
    });
    pendingParts = buildParts(clientName, lines);
    totalParts = pendingParts.length;
  }

  const text = pendingParts.shift();
  const url = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
  updateWhatsappButton();
}
