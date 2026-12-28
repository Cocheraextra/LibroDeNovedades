// ! MÓDULO EDITOR DE FOTOS (ROTAR, ESPEJEAR Y RECORTE OPCIONAL)
const PhotoEditor = (() => {
    const canvas = document.getElementById("editor-canvas");
    const ctx = canvas.getContext("2d");

    const toolbarMain = document.getElementById("editor-toolbar-main");
    const cropPanel = document.getElementById("editor-crop-panel");
    const footerActions = document.getElementById("editor-footer-actions");

    const cropTop = document.getElementById("crop-top");
    const cropBottom = document.getElementById("crop-bottom");
    const cropLeft = document.getElementById("crop-left");
    const cropRight = document.getElementById("crop-right");

    let workingCanvas = null;
    let isCropping = false;

    // * Carga una imagen base64 en el canvas de trabajo
    function load(dataUrl) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                workingCanvas = document.createElement("canvas");
                workingCanvas.width = img.width;
                workingCanvas.height = img.height;
                const wCtx = workingCanvas.getContext("2d");
                wCtx.fillStyle = "#FFFFFF";
                wCtx.fillRect(0, 0, img.width, img.height);
                wCtx.drawImage(img, 0, 0);

                exitCropMode();
                render();
                resolve();
            };
            img.src = dataUrl;
        });
    }

    // * Dibuja la imagen actual y, si está activo el recorte, muestra la guía
    function render() {
        if (!workingCanvas) return;

        canvas.width = workingCanvas.width;
        canvas.height = workingCanvas.height;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(workingCanvas, 0, 0);

        if (isCropping) {
            const t = (Number(cropTop.value) / 100) * canvas.height;
            const b = (Number(cropBottom.value) / 100) * canvas.height;
            const l = (Number(cropLeft.value) / 100) * canvas.width;
            const r = (Number(cropRight.value) / 100) * canvas.width;

            // * Oscurecemos la zona que se va a recortar
            ctx.fillStyle = "rgba(18, 50, 84, 0.55)";
            ctx.fillRect(0, 0, canvas.width, t);
            ctx.fillRect(0, canvas.height - b, canvas.width, b);
            ctx.fillRect(0, t, l, canvas.height - t - b);
            ctx.fillRect(canvas.width - r, t, r, canvas.height - t - b);

            // * Borde dorado marcando el área final
            ctx.strokeStyle = "#b58d3d";
            ctx.lineWidth = Math.max(3, Math.round(canvas.width / 180));
            ctx.strokeRect(l, t, canvas.width - l - r, canvas.height - t - b);
        }
    }

    // ? Rotación real de 90° intercambiando ancho y alto (nunca recorta)
    function rotate(degrees) {
        if (!workingCanvas) return;

        const rad = (degrees * Math.PI) / 180;
        const rotated = document.createElement("canvas");
        rotated.width = workingCanvas.height;
        rotated.height = workingCanvas.width;

        const rCtx = rotated.getContext("2d");
        rCtx.fillStyle = "#FFFFFF";
        rCtx.fillRect(0, 0, rotated.width, rotated.height);
        rCtx.translate(rotated.width / 2, rotated.height / 2);
        rCtx.rotate(rad);
        rCtx.drawImage(
            workingCanvas,
            -workingCanvas.width / 2,
            -workingCanvas.height / 2
        );

        workingCanvas = rotated;
        render();
    }

    // ? Volteo horizontal (espejo)
    function flipHorizontal() {
        if (!workingCanvas) return;

        const flipped = document.createElement("canvas");
        flipped.width = workingCanvas.width;
        flipped.height = workingCanvas.height;

        const fCtx = flipped.getContext("2d");
        fCtx.translate(flipped.width, 0);
        fCtx.scale(-1, 1);
        fCtx.drawImage(workingCanvas, 0, 0);

        workingCanvas = flipped;
        render();
    }

    function enterCropMode() {
        isCropping = true;
        cropTop.value = 0;
        cropBottom.value = 0;
        cropLeft.value = 0;
        cropRight.value = 0;
        toolbarMain.hidden = true;
        footerActions.hidden = true;
        cropPanel.hidden = false;
        render();
    }

    function exitCropMode() {
        isCropping = false;
        toolbarMain.hidden = false;
        footerActions.hidden = false;
        cropPanel.hidden = true;
        render();
    }

    function applyCrop() {
        if (!workingCanvas) return;

        const t = Math.round((Number(cropTop.value) / 100) * workingCanvas.height);
        const b = Math.round((Number(cropBottom.value) / 100) * workingCanvas.height);
        const l = Math.round((Number(cropLeft.value) / 100) * workingCanvas.width);
        const r = Math.round((Number(cropRight.value) / 100) * workingCanvas.width);

        const newW = Math.max(50, workingCanvas.width - l - r);
        const newH = Math.max(50, workingCanvas.height - t - b);

        const cropped = document.createElement("canvas");
        cropped.width = newW;
        cropped.height = newH;

        const cCtx = cropped.getContext("2d");
        cCtx.fillStyle = "#FFFFFF";
        cCtx.fillRect(0, 0, newW, newH);
        cCtx.drawImage(workingCanvas, l, t, newW, newH, 0, 0, newW, newH);

        workingCanvas = cropped;
        exitCropMode();
    }

    function exportResult() {
        const dataUrl = workingCanvas.toDataURL(
            "image/jpeg",
            CONFIG.JPEG_QUALITY
        );
        return {
            dataUrl,
            width: workingCanvas.width,
            height: workingCanvas.height,
        };
    }

    // * Actualización en vivo al mover los sliders de recorte
    [cropTop, cropBottom, cropLeft, cropRight].forEach((input) => {
        input.addEventListener("input", render);
    });

    return {
        load,
        rotate,
        flipHorizontal,
        enterCropMode,
        exitCropMode,
        applyCrop,
        exportResult,
    };
})();