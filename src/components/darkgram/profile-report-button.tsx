"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { ReportDialog } from "@/components/darkgram/report-dialog";

export function ProfileReportButton({ profileId }: { profileId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Denunciar perfil"
        title="Denunciar perfil"
        onClick={() => setOpen(true)}
        className="inline-flex size-8 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-wine hover:text-foreground"
      >
        <Flag className="size-4" />
      </button>
      <ReportDialog open={open} onOpenChange={setOpen} targetKind="profile" targetId={profileId} />
    </>
  );
}
