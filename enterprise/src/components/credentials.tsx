"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, Modal } from "@/components/ui";

export function CredentialsModal({ open, onClose, title = "Account created", rows, note }: { open: boolean; onClose: () => void; title?: string; rows: { label: string; value: string }[]; note?: string }) {
  const [copied, setCopied] = useState(false);
  const text = rows.map((r) => `${r.label}: ${r.value}`).join("\n");
  return (
    <Modal open={open} onClose={onClose} title={title} description="Share these sign-in details securely. The password is shown only once." size="sm">
      <dl className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3">
            <dt className="text-xs text-zinc-500">{r.label}</dt>
            <dd className="select-all break-all font-mono text-sm text-zinc-800">{r.value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-3 text-xs text-zinc-500">{note}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            navigator.clipboard?.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
        </Button>
        <Button onClick={onClose}>Done</Button>
      </div>
    </Modal>
  );
}
