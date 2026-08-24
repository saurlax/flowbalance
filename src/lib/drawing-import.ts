export async function fileToDisplayBlob(
  file: File,
  pageNumber = 1,
): Promise<{
  blob: Blob;
  mimeType: string;
  pageNumber?: number;
  pageCount?: number;
}> {
  if (file.type !== "application/pdf")
    return { blob: file, mimeType: file.type };
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.mjs",
    import.meta.url,
  ).toString();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data: bytes }).promise;
  const pageIndex = Math.max(1, Math.min(pageNumber, pdf.numPages));
  const page = await pdf.getPage(pageIndex);
  const viewport = page.getViewport({ scale: 1.6 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("无法创建 PDF 渲染画布");
  await page.render({ canvas, canvasContext: context, viewport }).promise;
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) =>
        value ? resolve(value) : reject(new Error("PDF 页面转换失败")),
      "image/png",
    ),
  );
  return {
    blob,
    mimeType: "image/png",
    pageNumber: pageIndex,
    pageCount: pdf.numPages,
  };
}
