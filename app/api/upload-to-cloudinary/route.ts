import { NextRequest, NextResponse } from "next/server"
import { createHash } from "node:crypto"

// Accepts { image: dataUrl }, uploads to Cloudinary (secret stays server-side), returns { url }
export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json()
    if (typeof image !== "string" || !image.startsWith("data:image/")) {
      return NextResponse.json({ error: "image data URL required" }, { status: 400 })
    }

    const cloud = process.env.CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET
    if (!cloud || !apiKey || !apiSecret) {
      return NextResponse.json({ error: "Cloudinary is not configured" }, { status: 500 })
    }

    const timestamp = Math.floor(Date.now() / 1000)
    const signature = createHash("sha1")
      .update(`folder=pkdmart&timestamp=${timestamp}${apiSecret}`)
      .digest("hex")

    const body = new FormData()
    body.set("file", image)
    body.set("api_key", apiKey)
    body.set("timestamp", String(timestamp))
    body.set("folder", "pkdmart")
    body.set("signature", signature)

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
      method: "POST",
      body,
    })
    const data = await res.json()
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "Upload failed" },
        { status: 502 }
      )
    }

    return NextResponse.json({ url: data.secure_url })
  } catch (error: any) {
    console.error("[upload-to-cloudinary]", error)
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 })
  }
}
