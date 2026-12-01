// Cloudinary resizes and compresses on its own CDN, so product images skip
// Vercel's image optimizer. Local files in /public are served as they are.
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.includes("res.cloudinary.com") && src.includes("/upload/")) {
    const q = quality ? `q_${quality}` : "q_auto";
    return src.replace("/upload/", `/upload/w_${width},c_limit,${q},f_auto/`);
  }
  return `${src}?w=${width}`;
}
