import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsiteSeo } from "../../lib/seo-analyzer";
import { useSearchParams } from "next/dist/client/components/navigation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Please provide a valid website URL." },
        { status: 400 },
      );
    }

    // Basic URL format validation
    const candidate = /^https?:\/\//i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`;
    let parsed: URL;
    try {
      parsed = new URL(candidate);
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format. Example: https://example.com" },
        { status: 400 },
      );
    }

    // Block localhost / private IP SSRF attempts
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname.startsWith("192.168.") ||
      parsed.hostname.startsWith("10.")
    ) {
      return NextResponse.json(
        { error: "Private or local network URLs cannot be audited." },
        { status: 400 },
      );
    }

    const report = await analyzeWebsiteSeo(candidate);
    return NextResponse.json(report);
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch or analyze the target website.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
