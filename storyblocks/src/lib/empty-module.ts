// jsPDF loads html2canvas, DOMPurify and canvg on demand for pdf.html() and SVG import.
// Storyblocks draws its pictures itself, so these are swapped for this empty module
// (saves ~380 kB in the single-file build). See vite configs.
export default {}
