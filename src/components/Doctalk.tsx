"use client";
import { useState } from "react";
import { UploadBox } from "../app/UploadBox";
import { Chat } from "../app/Chat";

export function DocTalk() {
  const [doc, setDoc] = useState<{ id: string; name: string } | null>(null);

  if (!doc) return <UploadBox onUploaded={(id, name) => setDoc({ id, name })} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">📄 {doc.name}</p>
        <button className="text-sm underline" onClick={() => setDoc(null)}>
          Upload another PDF
        </button>
      </div>
      {/* key={doc.id}: a new document gives a fresh Chat with empty history */}
      <Chat key={doc.id} documentId={doc.id} />
    </div>
  );
}
