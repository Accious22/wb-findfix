"use client";

import { Button } from "@/components/ui";

/** Opens the browser's print dialog, where the customer can also save the receipt as a PDF. */
export function PrintButton() {
  return <Button onClick={() => window.print()}>Print or save as PDF</Button>;
}
