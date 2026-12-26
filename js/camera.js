// ! MÓDULO DE PROCESAMIENTO Y COMPRESIÓN DE IMÁGENES
// ? Redimensiona y comprime la foto seleccionada para reducir peso sin perder lectura
function processImageFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onerror = () => reject(new Error("No se pudo leer la imagen."));

        reader.onload = (event) => {
            const img = new Image();

            img.onerror = () =>
                reject(new Error("El archivo no es una imagen válida."));

            img.onload = () => {
                let { width, height } = img;

                // * Limitamos el ancho máximo manteniendo la proporción
                if (width > CONFIG.MAX_IMAGE_WIDTH) {
                    height = Math.round(
                        (height * CONFIG.MAX_IMAGE_WIDTH) / width
                    );
                    width = CONFIG.MAX_IMAGE_WIDTH;
                }

                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#FFFFFF";
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL(
                    "image/jpeg",
                    CONFIG.JPEG_QUALITY
                );

                resolve({
                    id: Date.now() + Math.random().toString(16).slice(2),
                    dataUrl,
                    width,
                    height,
                });
            };

            img.src = event.target.result;
        };

        reader.readAsDataURL(file);
    });
}