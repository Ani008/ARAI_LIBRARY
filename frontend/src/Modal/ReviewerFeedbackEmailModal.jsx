import React, { useRef, useState } from "react";
import { X, Send, Loader2 } from "lucide-react";
import api from "../services/api";

// Preview (editable) + send the reviewer-comments email to the paper's authors.
const ReviewerFeedbackEmailModal = ({
  isOpen,
  onClose,
  paperId,
  recipients = [],
  initialSubject,
  initialHtml,
}) => {
  const editableRef = useRef(null);
  const [subject, setSubject] = useState(initialSubject);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  if (!isOpen) return null;

  const handleSend = async () => {
    if (recipients.length === 0) {
      setError("No author emails found. Add an author email and save the paper.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await api.post(`/ajmtpapers/${paperId}/send-authors-email`, {
        emails: recipients,
        subject,
        html: editableRef.current.innerHTML,
      });
      setSent(true);
      setTimeout(onClose, 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send email");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white w-full max-w-3xl max-h-[90vh] flex flex-col rounded-lg shadow-xl overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b">
          <h3 className="font-semibold">Email to Authors – Reviewer Comments</h3>
          <button type="button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {error && <div className="text-red-600 bg-red-50 p-2 rounded text-sm">{error}</div>}
          {sent && <div className="text-green-700 bg-green-50 p-2 rounded text-sm">Email sent!</div>}

          <div className="text-sm text-gray-600">
            <span className="font-medium">To (BCC):</span>{" "}
            {recipients.length ? recipients.join(", ") : "—"}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Subject</label>
            <input
              className="w-full p-2 border rounded text-sm"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div
            ref={editableRef}
            contentEditable
            suppressContentEditableWarning
            className="p-4 bg-gray-50 border rounded min-h-[350px] text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            dangerouslySetInnerHTML={{ __html: initialHtml }}
          />
          <p className="text-xs text-gray-500">You can edit the email text above before sending.</p>
        </div>

        <div className="flex justify-end gap-3 p-4 border-t bg-gray-50">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded text-sm">
            Close
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || sent}
            className="px-5 py-2 bg-emerald-600 text-white rounded text-sm flex items-center disabled:opacity-60"
          >
            {sending ? <Loader2 className="animate-spin mr-2" size={16} /> : <Send className="mr-2" size={16} />}
            Send Email
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReviewerFeedbackEmailModal;
