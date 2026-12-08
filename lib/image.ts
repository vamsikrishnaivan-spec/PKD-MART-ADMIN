// Downscale first so upload requests stay small
export function fileToDataUrl(file: File, max = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height)
      // keep PNG transparency, compress everything else
      resolve(canvas.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.8))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Could not read image file"))
    }
    img.src = url
  })
}

// Compress locally, then store on Cloudinary — MongoDB keeps only the URL
export async function uploadImage(file: File): Promise<string> {
  const res = await fetch("/api/upload-to-cloudinary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: await fileToDataUrl(file) }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || "Upload failed")
  return data.url
}
