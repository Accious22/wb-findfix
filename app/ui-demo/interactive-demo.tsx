"use client";

import { useState } from "react";
import { Button, Modal, useToast } from "@/components/ui";

export function InteractiveDemo() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setOpen(true)}>Open modal</Button>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => toast({ title: "Booking sent", description: "We're finding a technician.", tone: "info" })}>
          Info toast
        </Button>
        <Button variant="secondary" onClick={() => toast({ title: "Payment verified", tone: "success" })}>
          Success toast
        </Button>
        <Button variant="secondary" onClick={() => toast({ title: "Slot is filling up", description: "Book soon to keep this time.", tone: "warning" })}>
          Warning toast
        </Button>
        <Button variant="secondary" onClick={() => toast({ title: "Upload failed", description: "Check your connection and try again.", tone: "error" })}>
          Error toast
        </Button>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Cancel this booking?"
        description="Cancelling less than 24 hours before the slot carries a fee."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep booking
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setOpen(false);
                toast({ title: "Booking cancelled", tone: "success" });
              }}
            >
              Cancel booking
            </Button>
          </>
        }
      />
    </div>
  );
}
