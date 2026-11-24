import { NextResponse } from "next/server";
import {
  countryFromRequestHeaders,
  regionFromCountryCode,
} from "../../../lib/geo-region";

export const runtime = "edge";

export function GET(request: Request) {
  const country = countryFromRequestHeaders(request.headers);
  const region = regionFromCountryCode(country);
  return NextResponse.json(
    { region, country: country || null },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
