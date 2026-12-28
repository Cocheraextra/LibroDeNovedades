// ! CONTROLADOR PRINCIPAL - LIBRO DE NOVEDADES (UTHGRA SASSO)
let currentPin = "";
let photos = [];
let previewPhotoId = null;

// ? Referencias del DOM
const viewLogin = document.getElementById("view-login");
const viewUpload = document.getElementById("view-upload");
const viewSuccess = document.getElementById("view-success");

const formPin = document.getElementById("form-pin");
const pinInput = document.getElementById("pin-input");
const pinError = document.getElementById("pin-error");
const btnLogin = document.getElementById("btn-login");
const btnTogglePin = document.getElementById("btn-toggle-pin");
const iconEyeOpen = document.getElementById("icon-eye-open");
const iconEyeClosed = document.getElementById("icon-eye-closed");

const todayLabel = document.getElementById("today-label");
const btnLogout = document.getElementById("btn-logout");
const btnOpenSource = document.getElementById("btn-open-source");
const cameraInput = document.getElementById("camera-input");
const galleryInput = document.getElementById("gallery-input");

const photosGrid = document.getElementById("photos-grid");
const photoCount = document.getElementById("photo-count");
const emptyState = document.getElementById("empty-state");
const uploadStatus = document.getElementById("upload-status");
const btnSend = document.getElementById("btn-send");

const successFilename = document.getElementById("success-filename");
const btnNew = document.getElementById("btn-new");

// ? Referencias de modales
const modalSource = document.getElementById("modal-source");
const btnChooseCamera = document.getElementById("btn-choose-camera");
const btnChooseGallery = document.getElementById("btn-choose-gallery");

const modalPreview = document.getElementById("modal-preview");
const previewTitle = document.getElementById("preview-title");
const btnRotateLeft = document.getElementById("btn-rotate-left");
const btnRotateRight = document.getElementById("btn-rotate-right");
const btnFlipH = document.getElementById("btn-flip-h");
const btnCropMode = document.getElementById("btn-crop-mode");
const btnCropApply = document.getElementById("btn-crop-apply");
const btnCropCancel = document.getElementById("btn-crop-cancel");
const btnPreviewSave = document.getElementById("btn-preview-save");
const btnPreviewDelete = document.getElementById("btn-preview-delete");

const modalPuesto = document.getElementById("modal-puesto");
const puestoButtons = document.querySelectorAll(".btn-puesto");

// * Fechas y nombres
function getFormattedDate() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
}

function getFormattedDateTime() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, "0");
    const min = String(now.getMinutes()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function getFileName(puesto) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yy = String(now.getFullYear()).slice(-2);
    const hh = String(now.getHours()).padStart(2, "0");
    const min = String(now.getMinutes()).padStart(2, "0");
    const puestoClean = puesto.replace(/\s+/g, "_");
    return `${puestoClean}_${dd}-${mm}-${yy}_${hh}-${min}.pdf`;
}

function showView(viewElement) {
    [viewLogin, viewUpload, viewSuccess].forEach((v) =>
        v.classList.remove("active")
    );
    viewElement.classList.add("active");
}

function openModal(modal) {
    modal.hidden = false;
}

function closeModal(modal) {
    modal.hidden = true;
}

document.querySelectorAll("[data-close]").forEach((el) => {
    el.addEventListener("click", () => {
        const targetModal = document.getElementById(
            el.getAttribute("data-close")
        );
        if (targetModal) closeModal(targetModal);
    });
});

todayLabel.textContent = `Fecha: ${getFormattedDate()}`;

// ! MOSTRAR / OCULTAR PIN (OJITO)
btnTogglePin.addEventListener("click", () => {
    const isPassword = pinInput.type === "password";
    pinInput.type = isPassword ? "text" : "password";
    iconEyeOpen.hidden = isPassword;
    iconEyeClosed.hidden = !isPassword;
    btnTogglePin.setAttribute(
        "aria-label",
        isPassword ? "Ocultar PIN" : "Mostrar PIN"
    );
});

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

// ! MODAL DE ORIGEN (CÁMARA / GALERÍA)
btnOpenSource.addEventListener("click", () => openModal(modalSource));

btnChooseCamera.addEventListener("click", () => {
    closeModal(modalSource);
    cameraInput.click();
});

btnChooseGallery.addEventListener("click", () => {
    closeModal(modalSource);
    galleryInput.click();
});

// ! MANEJO DE FOTOS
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

// ! EDITOR DE FOTOS (ROTAR, ESPEJEAR, RECORTE OPCIONAL)
async function openPreview(photo, index) {
    previewPhotoId = photo.id;
    previewTitle.textContent = `Editar página ${index + 1}`;
    await PhotoEditor.load(photo.dataUrl);
    openModal(modalPreview);
}

btnRotateLeft.addEventListener("click", () => PhotoEditor.rotate(-90));
btnRotateRight.addEventListener("click", () => PhotoEditor.rotate(90));
btnFlipH.addEventListener("click", () => PhotoEditor.flipHorizontal());
btnCropMode.addEventListener("click", () => PhotoEditor.enterCropMode());
btnCropApply.addEventListener("click", () => PhotoEditor.applyCrop());
btnCropCancel.addEventListener("click", () => PhotoEditor.exitCropMode());

btnPreviewSave.addEventListener("click", () => {
    if (!previewPhotoId) return;
    const edited = PhotoEditor.exportResult();

    photos = photos.map((p) =>
        p.id === previewPhotoId ? { ...p, ...edited } : p
    );

    previewPhotoId = null;
    closeModal(modalPreview);
    renderPhotos();
});

btnPreviewDelete.addEventListener("click", () => {
    if (!previewPhotoId) return;
    photos = photos.filter((p) => p.id !== previewPhotoId);
    previewPhotoId = null;
    closeModal(modalPreview);
    renderPhotos();
});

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
        removeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            photos = photos.filter((p) => p.id !== photo.id);
            renderPhotos();
        });

        item.addEventListener("click", () => openPreview(photo, index));

        item.appendChild(img);
        item.appendChild(label);
        item.appendChild(removeBtn);
        photosGrid.appendChild(item);
    });
}

// ! ENVÍO EN DOS PASOS: ANALIZAR CON IA -> SUBIR UN SOLO PDF
btnSend.addEventListener("click", () => {
    if (photos.length === 0) return;
    openModal(modalPuesto);
});

puestoButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const puesto = btn.getAttribute("data-puesto");
        closeModal(modalPuesto);
        uploadLibro(puesto);
    });
});

async function uploadLibro(puesto) {
    btnSend.disabled = true;
    btnOpenSource.disabled = true;
    uploadStatus.textContent = "Analizando notas con IA...";
    uploadStatus.hidden = false;

    try {
        const photosBase64 = photos.map((p) => p.dataUrl.split(",")[1]);

        let aiData = null;
        try {
            const aiRes = await fetch(CONFIG.SCRIPT_URL, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                    action: "analyze",
                    pin: currentPin,
                    puesto,
                    photosBase64,
                }),
            });
            const aiJson = await aiRes.json();
            if (aiJson.ok) {
                aiData = aiJson.aiData;
            }
        } catch (aiErr) {
            aiData = null;
        }

        uploadStatus.textContent = `Guardando PDF en ${puesto}...`;
        const dateTimeLabel = getFormattedDateTime();
        const fileName = getFileName(puesto);
        const pdfBase64 = buildPdfBase64(
            photos,
            dateTimeLabel,
            puesto,
            aiData
        );

        const description = aiData
            ? `RESUMEN:\n${aiData.resumen}\n\nTRANSCRIPCIÓN:\n${aiData.transcripcion}\n\nPALABRAS CLAVE: ${aiData.palabrasClave}`
            : "";

        const res = await fetch(CONFIG.SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
                action: "upload",
                pin: currentPin,
                puesto,
                fileName,
                pdfBase64,
                description,
            }),
        });

        const data = await res.json();

        if (!data.ok) {
            throw new Error(data.error || "No se pudo subir el archivo.");
        }

        successFilename.textContent = `Guardado en ${puesto}: ${fileName}`;
        photos = [];
        renderPhotos();
        showView(viewSuccess);
    } catch (err) {
        uploadStatus.textContent = `Error: ${err.message}`;
        btnSend.disabled = false;
    } finally {
        btnOpenSource.disabled = false;
    }
}

// ? Navegación auxiliar
btnNew.addEventListener("click", () => {
    uploadStatus.hidden = true;
    showView(viewUpload);
});

btnLogout.addEventListener("click", () => {
    currentPin = "";
    photos = [];
    pinInput.value = "";
    pinInput.type = "password";
    iconEyeOpen.hidden = false;
    iconEyeClosed.hidden = true;
    renderPhotos();
    uploadStatus.hidden = true;
    showView(viewLogin);
});