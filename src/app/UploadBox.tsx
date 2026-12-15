"use client";
import { useState } from "react";

export function UploadBox({ onUploaded }: { onUploaded: (id: string, name: string) => void }) {
    const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");
    const [error, setError] = useState("");

    async function handleFile(file: File) {
        setStatus("uploading");
        try {
            const form = new FormData();
            form.append("file", file);
            const res = await fetch("/api/upload", { method: "POST", body: form });
            const data = await res.json();
            if (!res.ok || typeof data.docId !== "string") {
                setStatus("error");
                setError(data.error ?? "Upload succeeded but no document ID was returned");
                return;
            }
            onUploaded(data.docId, data.name);
        } catch {
            setStatus("error");
            setError("Network error. Please try again.");
        }
    }

    return (
        <div className="rounded-xl border-2 border-dashed p-10 text-center">
            <p className="mb-4 font-medium">Upload a PDF to start chatting</p>
            <input
                type="file"
                accept="application/pdf"
                disabled={status === "uploading"}
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                }}
            />
            {/* {condition && <p>...</p>} shows the element only when condition is true */}
            {status === "uploading" && <p className="mt-4 text-sm">Reading and indexing your PDF…</p>}
            {status === "error" && <p className="mt-4 text-sm text-red-600">{error}</p>}
        </div>
    );
}
