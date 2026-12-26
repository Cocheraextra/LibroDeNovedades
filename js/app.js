// ! CONTROLADOR PRINCIPAL - LIBRO DE NOVEDADES
let currentPin = "";
let photos = [];

// ? Referencias del DOM
const viewLogin = document.getElementById("view-login");
const viewUpload = document.getElementById("view-upload");
const viewSuccess = document.getElementById("view-success");

const formPin = document.getElementById("form-pin");
const pinInput = document.getElementById("pin-input");
const pinError = document.getElementById("pin-error");
const btnLogin = document.getElementById("btn-login");

const todayLabel = document.getElementById("today-label");
const btnLogout = document.getElementById("btn-logout");
const btnCamera = document.getElementById("btn-camera");
const btnGallery = document.getElementById("btn-gallery");
const cameraInput = document.getElementById("camera-input");
const galleryInput = document.getElementById("gallery-input");

const photosGrid = document.getElementById("photos-grid");
const photoCount = document.getElementById("photo-count");
const emptyState = document.getElementById("empty-state");
const uploadStatus = document.getElementById("upload-status");
const btnSend = document.getElementById("btn-send");

const successFilename = document.getElementById("success-filename");
const btnNew = document.getElementById("btn-new");

// * Inicialización de fecha visible
function getFormattedDate() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
}

function getFileName() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const min = String(now.getMinutes()).padStart(2, "0");
    return `Libro_${yyyy}-${mm}-${dd}_${hh}-${min}.pdf`;
}

function showView(viewElement) {
    [viewLogin, viewUpload, viewSuccess].forEach((v) =>
        v.classList.remove("active")
    );
    viewElement.classList.add("active");
}

todayLabel.textContent = `Fecha: ${getFormattedDate()}`;

// ! VALIDACIÓN DEL PIN CONTRA APPS SCRIPT
formPin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pin = pinInput.value.trim();

    if (!pin) return;

    pinError.hidden = true;
    btnLogin.disabled = true;
    btnLogin.textContent = "Verificando...";

    try {
        const res = await fetch(CONFIG.SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "verify", pin }),
        });

        const data = await res.json();

        if (!data.ok) {
            pinError.textContent = data.error || "PIN incorrecto.";
            pinError.hidden = false;
            pinInput.value = "";
            pinInput.focus();
            return;
        }

        currentPin = pin;
        showView(viewUpload);
    } catch (err) {
        pinError.textContent = "Error de conexión. Revisá tu internet.";
        pinError.hidden = false;
    } finally {
        btnLogin.disabled = false;
        btnLogin.textContent = "Ingresar";
    }
});

// ! MANEJO DE FOTOS
btnCamera.addEventListener("click", () => cameraInput.click());
btnGallery.addEventListener("click", () => galleryInput.click());

async function handleFiles(fileList) {
    if (!fileList || fileList.length === 0) return;

    uploadStatus.textContent = "Procesando foto...";
    uploadStatus.hidden = false;

    for (const file of fileList) {
        try {
            const processed = await processImageFile(file);
            photos.push(processed);
        } catch (err) {
            alert(err.message);
        }
    }

    uploadStatus.hidden = true;
    cameraInput.value = "";
    galleryInput.value = "";
    renderPhotos();
}

cameraInput.addEventListener("change", (e) => handleFiles(e.target.files));
galleryInput.addEventListener("change", (e) => handleFiles(e.target.files));

function renderPhotos() {
    photosGrid.innerHTML = "";
    photoCount.textContent = photos.length;
    btnSend.disabled = photos.length === 0;

    if (photos.length === 0) {
        photosGrid.appendChild(emptyState);
        return;
    }

    photos.forEach((photo, index) => {
        const item = document.createElement("div");
        item.className = "photo-item";

        const img = document.createElement("img");
        img.src = photo.dataUrl;
        img.alt = `Foto ${index + 1}`;

        const label = document.createElement("span");
        label.className = "photo-index";
        label.textContent = `Pág. ${index + 1}`;

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "btn-remove";
        removeBtn.textContent = "×";
        removeBtn.setAttribute("aria-label", "Borrar foto");
        removeBtn.addEventListener("click", () => {
            photos = photos.filter((p) => p.id !== photo.id);
            renderPhotos();
        });

        item.appendChild(img);
        item.appendChild(label);
        item.appendChild(removeBtn);
        photosGrid.appendChild(item);
    });
}

// ! ENVÍO DEL PDF A GOOGLE DRIVE
btnSend.addEventListener("click", async () => {
    if (photos.length === 0) return;

    btnSend.disabled = true;
    btnCamera.disabled = true;
    btnGallery.disabled = true;
    uploadStatus.textContent = "Generando PDF y enviando a Drive...";
    uploadStatus.hidden = false;

    try {
        const dateTitle = getFormattedDate();
        const fileName = getFileName();
        const pdfBase64 = buildPdfBase64(photos, dateTitle);

        const res = await fetch(CONFIG.SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
                action: "upload",
                pin: currentPin,
                fileName,
                pdfBase64,
            }),
        });

        const data = await res.json();

        if (!data.ok) {
            throw new Error(data.error || "No se pudo subir el archivo.");
        }

        successFilename.textContent = `Archivo guardado: ${fileName}`;
        photos = [];
        renderPhotos();
        showView(viewSuccess);
    } catch (err) {
        uploadStatus.textContent = `Error: ${err.message}`;
        btnSend.disabled = false;
    } finally {
        btnCamera.disabled = false;
        btnGallery.disabled = false;
    }
});

// ? Navegación auxiliar
btnNew.addEventListener("click", () => {
    uploadStatus.hidden = true;
    showView(viewUpload);
});

btnLogout.addEventListener("click", () => {
    currentPin = "";
    photos = [];
    pinInput.value = "";
    renderPhotos();
    uploadStatus.hidden = true;
    showView(viewLogin);
});