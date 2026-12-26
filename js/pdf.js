// ! MÓDULO DE GENERACIÓN DEL PDF
// ? Arma el PDF con la fecha como título arriba y una foto por hoja A4
function buildPdfBase64(photos, dateTitle) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 12;

    photos.forEach((photo, index) => {
        if (index > 0) {
            doc.addPage();
        }

        // * Título superior con la fecha del día
        let topOffset = margin;
        if (index === 0) {
            doc.setFont("helvetica", "bold");
            doc.setFontSize(16);
            doc.text(`Libro de Novedades - ${dateTitle}`, pageWidth / 2, 16, {
                align: "center",
            });
            topOffset = 24;
        } else {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
            doc.setTextColor(120);
            doc.text(
                `${dateTitle} - Página ${index + 1} de ${photos.length}`,
                pageWidth / 2,
                12,
                { align: "center" }
            );
            doc.setTextColor(0);
            topOffset = 18;
        }

        // * Calculamos el tamaño para que la foto entre perfecta sin deformarse
        const maxWidth = pageWidth - margin * 2;
        const maxHeight = pageHeight - topOffset - margin;
        const ratio = photo.width / photo.height;

        let renderWidth = maxWidth;
        let renderHeight = renderWidth / ratio;

        if (renderHeight > maxHeight) {
            renderHeight = maxHeight;
            renderWidth = renderHeight * ratio;
        }

        const x = (pageWidth - renderWidth) / 2;
        doc.addImage(photo.dataUrl, "JPEG", x, topOffset, renderWidth, renderHeight);
    });

    // * Quitamos el prefijo "data:application/pdf;filename=...;base64,"
    const dataUri = doc.output("datauristring");
    return dataUri.split(",")[1];
}