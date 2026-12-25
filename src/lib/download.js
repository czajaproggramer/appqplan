// Downloads a blob: URL as a file, and frees it once it has surely been read.
export function download(url, fileName) {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
}
