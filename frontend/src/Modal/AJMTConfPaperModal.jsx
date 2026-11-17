import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Plus,
  Trash2,
  Upload,
  Mail,
  Check,
  Loader2,
  FileText,
  Eye,
  AlertCircle,
  Calendar,
} from "lucide-react";
import ConfEmailPreviewModal from "./ConfEmailPreviewModal";
import AbstractEmailPreviewModal from "./AbstractEmailPreviewModal";
import api from "../services/api";

// Set to false later if the PDF upload is not needed for conference papers.
const PDF_REQUIRED = true;

const EMPTY_FORM = {
  uniqueId: "",
  finalPaperNo: "",
  finalPaperReceivedDate: "",
  paperTitle: "",
  sessionNoTitle: "",
  abstractAcceptance: "",
  abstractText: "",
  abstractDate: "",
  manuscriptDate: "",
  plagiarismDate: "",
  plagiarismCheckedOnDate: "",
  plagiarismPercentage: "",
  grammarQualityPercentage: "",
  aiPlagiarismPercentage: "",
  plagiarismRemarks: "",
  status: "Draft",
  manuscriptReceivedDate: "",
  copyrightReceived: "",
  organizationApproved: "",
  organizationApprovedDate: "",
  organizationApprovalOfJournal: "",
  remarks: "",
};

const STATUS_OPTIONS = [
  "Draft",
  "Manuscript Received",
  "Under Review",
  "Manuscript Accepted",
  "Manuscript Rejected",
  "Manuscript for Publication",
  "Manuscript for Presentation",
  "Withdrawn",
];

const PLAGIARISM_REMARK_OPTIONS = [
  "Acceptable",
  "Minor Revision",
  "High Plagiarism",
  "High AI Content",
];

const AJMTConfPaperModal = ({ isOpen, onClose, paper = null, mode = "create" }) => {
  const editableRef = useRef(null);
  const isEditMode = mode === "edit" && paper !== null;

  // Form Data State
  const [formData, setFormData] = useState(EMPTY_FORM);

  const [authors, setAuthors] = useState([
    {
      authorName: "",
      authorEmail: "",
      authorAddress: "",
      authorCity: "",
      authorInstitution: "",
      authorPhone: "",
    },
  ]);
  const [reviewers, setReviewers] = useState([]);
  const [abstractReviewers, setAbstractReviewers] = useState([]);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfFileName, setPdfFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [activeTab, setActiveTab] = useState("basic");
  const [fieldErrors, setFieldErrors] = useState({});
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [selectedReviewer, setSelectedReviewer] = useState(null);
  const [originalData, setOriginalData] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [showReviewFields, setShowReviewFields] = useState({});
  const [showAbsReviewFields, setShowAbsReviewFields] = useState({});
  const [absEmailModalOpen, setAbsEmailModalOpen] = useState(false);
  const [selectedAbsReviewer, setSelectedAbsReviewer] = useState(null);

  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState("");

  const [authorsEmailContent, setAuthorsEmailContent] = useState("");

  const toggleAbsReviewFields = (index) => {
    setShowAbsReviewFields((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const toggleReviewFields = (index) => {
    setShowReviewFields((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Pre-fill form when editing
  useEffect(() => {
    if (isEditMode && paper) {
      console.log(paper);
      const formatDate = (dateString) => {
        if (!dateString) return "";
        return new Date(dateString).toISOString().split("T")[0];
      };

      const formValues = {
        uniqueId: paper.uniqueId || "",
        finalPaperNo: paper.finalPaperNo || "",
        finalPaperReceivedDate: formatDate(paper.finalPaperReceivedDate),
        paperTitle: paper.paperTitle || "",
        sessionNoTitle: paper.sessionNoTitle || "",
        abstractAcceptance: paper.abstractAcceptance || "",
        abstractText: paper.abstractText || "",
        abstractDate: formatDate(paper.abstractDate),
        manuscriptDate: formatDate(paper.manuscriptDate),
        plagiarismDate: formatDate(paper.plagiarismDate),
        plagiarismCheckedOnDate: formatDate(paper.plagiarismCheckedOnDate),
        plagiarismPercentage: paper.plagiarismPercentage ?? "",
        grammarQualityPercentage: paper.grammarQualityPercentage ?? "",
        aiPlagiarismPercentage: paper.aiPlagiarismPercentage ?? "",
        plagiarismRemarks: paper.plagiarismRemarks || "",
        status: paper.status || "Draft",
        manuscriptReceivedDate: formatDate(paper.manuscriptReceivedDate),
        copyrightReceived: paper.copyrightReceived || "",
        organizationApproved: paper.organizationApproved || "",
        organizationApprovedDate: formatDate(paper.organizationApprovedDate),
        organizationApprovalOfJournal: paper.organizationApprovalOfJournal || "",
        remarks: paper.remarks || "",
      };

      setFormData(formValues);
      setOriginalData(formValues);
      setAuthors(
        paper.authors && paper.authors.length > 0
          ? [...paper.authors]
          : [
              {
                authorName: "",
                authorEmail: "",
                authorAddress: "",
                authorCity: "",
                authorInstitution: "",
                authorPhone: "",
                authorCountry: "",
              },
            ],
      );
      const loadedReviewers = (paper.reviewers || []).map((r) => ({
        ...r,
        dateOfSubmission: formatDate(r.dateOfSubmission),
        dateOfReceived: formatDate(r.dateOfReceived),
      }));

      setReviewers(loadedReviewers);

      // AUTO OPEN IF DATA EXISTS
      const visibility = {};
      loadedReviewers.forEach((r, index) => {
        if (
          r.dateOfSubmission ||
          r.dateOfReceived ||
          r.reviewerScore ||
          r.reviewerRemarks
        ) {
          visibility[index] = true;
        }
      });

      setShowReviewFields(visibility);
      const loadedAbsReviewers = (paper.abstractReviewers || []).map((r) => ({
        ...r,
        dateOfSubmission: formatDate(r.dateOfSubmission),
        dateOfReceived: formatDate(r.dateOfReceived),
      }));
      setAbstractReviewers(loadedAbsReviewers);

      const absVisibility = {};
      loadedAbsReviewers.forEach((r, index) => {
        if (
          r.dateOfSubmission ||
          r.dateOfReceived ||
          r.reviewerScore ||
          r.reviewerRemarks
        ) {
          absVisibility[index] = true;
        }
      });
      setShowAbsReviewFields(absVisibility);

      setPdfFileName(paper.paperFileName || "");
    } else {
      resetForm();
    }
  }, [paper, isEditMode]);

  useEffect(() => {
    if (isEditMode && originalData) {
      const changed = JSON.stringify(formData) !== JSON.stringify(originalData);
      setHasChanges(changed);
    }
  }, [formData, originalData, isEditMode]);

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setAuthors([
      {
        authorName: "",
        authorEmail: "",
        authorAddress: "",
        authorCity: "",
        authorInstitution: "",
        authorPhone: "",
      },
    ]);
    setReviewers([]);
    setAbstractReviewers([]);
    setShowAbsReviewFields({});
    setPdfFile(null);
    setPdfFileName("");
    setError("");
    setSuccess("");
    setFieldErrors({});
    setHasChanges(false);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.uniqueId.trim()) errors.uniqueId = "Unique ID is required";
    if (!formData.paperTitle.trim())
      errors.paperTitle = "Paper/Presentation title is required";
    if (!formData.sessionNoTitle.trim())
      errors.sessionNoTitle = "Session No. & Title is required";
    if (!formData.abstractAcceptance)
      errors.abstractAcceptance = "Abstract acceptance is required";

    const validAuthors = authors.filter((a) => a.authorName.trim());
    if (validAuthors.length === 0)
      errors.authors = "At least one author is required";
    if (PDF_REQUIRED && !isEditMode && !pdfFile)
      errors.pdfFile = "PDF file is required for new submissions";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleAuthorChange = (index, field, value) => {
    const newAuthors = [...authors];
    newAuthors[index][field] = value;
    setAuthors(newAuthors);
    if (fieldErrors.authors)
      setFieldErrors((prev) => ({ ...prev, authors: "" }));
  };

  const handleDownloadPaper = async () => {
    if (!paper?._id) return;

    try {
      const response = await api.get(`/ajmtconfpapers/${paper._id}/download`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(response.data);

      const link = document.createElement("a");
      link.href = url;
      link.download = pdfFileName || "paper.pdf";

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to download paper");
    }
  };

  const addAuthor = () => {
    setAuthors([
      ...authors,
      {
        authorName: "",
        authorEmail: "",
        authorAddress: "",
        authorCity: "",
        authorInstitution: "",
        authorPhone: "",
      },
    ]);
  };

  const removeAuthor = (index) => {
    if (authors.length > 1) setAuthors(authors.filter((_, i) => i !== index));
  };

  const handleReviewerChange = (index, field, value) => {
    const newReviewers = [...reviewers];
    newReviewers[index][field] = value;
    setReviewers(newReviewers);
  };

  const addReviewer = () => {
    const newIndex = reviewers.length;

    setReviewers([
      ...reviewers,
      {
        reviewerNumber: reviewers.length + 1,
        reviewerName: "",
        reviewerEmail: "",
        emailSent: false,
      },
    ]);

    setShowReviewFields((prev) => ({
      ...prev,
      [newIndex]: false,
    }));
  };

  const removeReviewer = async (index) => {
    const reviewer = reviewers[index];
    if (isEditMode && reviewer._id) {
      try {
        await api.delete(`/ajmtconfpapers/${paper._id}/reviewers/${reviewer._id}`);
      } catch (err) {
        setError(err.message);
        return;
      }
    }
    setReviewers(reviewers.filter((_, i) => i !== index));
    setShowReviewFields((prev) => {
      const updated = { ...prev };
      delete updated[index];
      return updated;
    });
  };

  // ---------- Abstract reviewers ----------
  const handleAbsReviewerChange = (index, field, value) => {
    const updated = [...abstractReviewers];
    updated[index][field] = value;
    setAbstractReviewers(updated);
  };

  const addAbstractReviewer = () => {
    const newIndex = abstractReviewers.length;

    setAbstractReviewers([
      ...abstractReviewers,
      {
        reviewerNumber: abstractReviewers.length + 1,
        reviewerName: "",
        reviewerEmail: "",
        emailSent: false,
      },
    ]);

    setShowAbsReviewFields((prev) => ({
      ...prev,
      [newIndex]: false,
    }));
  };

  const removeAbstractReviewer = async (index) => {
    const reviewer = abstractReviewers[index];
    if (isEditMode && reviewer._id) {
      try {
        await api.delete(
          `/ajmtconfpapers/${paper._id}/abstract-reviewers/${reviewer._id}`,
        );
      } catch (err) {
        setError(err.message);
        return;
      }
    }
    setAbstractReviewers(abstractReviewers.filter((_, i) => i !== index));
    setShowAbsReviewFields((prev) => {
      const updated = { ...prev };
      delete updated[index];
      return updated;
    });
  };

  const openAbsEmailPreview = (reviewer) => {
    setSelectedAbsReviewer(reviewer);
    setAbsEmailModalOpen(true);
  };

  const handleAbsEmailSent = (reviewerNumber) => {
    const updated = [...abstractReviewers];
    const index = updated.findIndex((r) => r.reviewerNumber === reviewerNumber);
    if (index !== -1) {
      updated[index].emailSent = true;
      updated[index].emailSentDate = new Date();
      setAbstractReviewers(updated);
    }
  };

  const handlePreviewAuthorsEmail = () => {
    const emails = authors
      .map((a) => a.authorEmail)
      .filter((e) => e && e.trim() !== "");

    if (emails.length === 0) {
      alert("No author emails found");
      return;
    }

    const html = authorsEmailContent;

    setEmailPreviewHtml(html);
    setShowEmailPreview(true);
  };

  const handleSendAuthorsEmail = async () => {
    const emails = authors
      .map((a) => a.authorEmail)
      .filter((e) => e && e.trim() !== "");

    if (emails.length === 0) {
      alert("No author emails found");
      return;
    }

    if (!paper?._id) {
      alert("Save paper before sending email");
      return;
    }

    const finalHtml = editableRef.current?.innerHTML ?? authorsEmailContent;

    try {
      await api.post(`/ajmtconfpapers/${paper._id}/send-authors-email`, {
        emails,
        paper: formData,
        html: finalHtml,
      });

      alert("Email sent successfully");
    } catch (err) {
      console.error("EMAIL ERROR:", err.response?.data || err);
      alert("Failed to send email");
    }
  };

  useEffect(() => {
    setAuthorsEmailContent(`
<p>Dear Author/s,</p>

<br/>
<b>Paper ID - ${formData.uniqueId}</b><br/>
<b>Paper/Presentation Title - ${formData.paperTitle}</b><br/>
<b>Abstract Date - ${formData.abstractDate}</b><br/>
<br/>

<p>
The plagiarism check was performed on your submitted paper by eliminating all references 
and author contact information. The plagiarism report displays <b>${formData.plagiarismPercentage || "NA"}%</b>,
The AI plagiarism report displays <b>${formData.aiPlagiarismPercentage || "NA"}%</b>.
The AI plagiarism review says <b>${formData.plagiarismRemarks || "NA"}</b>. The peer review might take up to two months. 
We will notify you via email once we receive the review copy.
</p>

<br/>

<p>
Login to the journal website and check the status of your article.
</p>

<br/>

<p>
Subscribe the journal to your institution. For more information, please read the 
subscription page of the Journal website at 
<a href="https://araijournal.com">https://araijournal.com</a>
</p>

<br/><br/>

<p>
Yours sincerely,<br/><br/>

Dr. A. Madhava Rao (Assistant Editor)<br/>
ARAI Journal of Mobility Technology<br/>
Sr. Manager, Knowledge Centre<br/>
ARAI, Kothrud<br/>
Tel: 202-6762-1126
</p>
`);
  }, [
    formData.uniqueId,
    formData.paperTitle,
    formData.abstractDate,
    formData.plagiarismPercentage,
    formData.aiPlagiarismPercentage,
    formData.plagiarismRemarks,
  ]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== "application/pdf") {
        setError("Only PDF files are allowed");
        setFieldErrors((prev) => ({
          ...prev,
          pdfFile: "Only PDF files are allowed",
        }));
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB");
        setFieldErrors((prev) => ({
          ...prev,
          pdfFile: "File size must be less than 10MB",
        }));
        return;
      }
      setPdfFile(file);
      setPdfFileName(file.name);
      setError("");
      setFieldErrors((prev) => ({ ...prev, pdfFile: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      setError("Please fix the errors before submitting");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      if (isEditMode) await handleUpdate();
      else await handleCreate();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    const formDataToSend = new FormData();
    Object.keys(formData).forEach((key) => {
      if (formData[key]) formDataToSend.append(key, formData[key]);
    });

    const validAuthors = authors.filter((a) => a.authorName.trim());
    validAuthors.forEach((author, index) => {
      Object.keys(author).forEach((key) => {
        if (author[key])
          formDataToSend.append(`authors[${index}][${key}]`, author[key]);
      });
    });

    if (pdfFile) formDataToSend.append("paperFile", pdfFile);

    const response = await api.post("/ajmtconfpapers", formDataToSend);

    const data = response.data;

    if (reviewers.length > 0) {
      const paperId = data.data._id;
      for (const reviewer of reviewers) {
        if (reviewer.reviewerName && reviewer.reviewerEmail) {
          try {
            await api.post(`/ajmtconfpapers/${paperId}/reviewers`, {
              reviewerNumber: reviewer.reviewerNumber,
              reviewerName: reviewer.reviewerName,
              reviewerEmail: reviewer.reviewerEmail,
            });
          } catch (err) {
            console.error("Error adding reviewer:", err);
          }
        }
      }
    }

    if (abstractReviewers.length > 0) {
      const paperId = data.data._id;
      for (const reviewer of abstractReviewers) {
        if (reviewer.reviewerName && reviewer.reviewerEmail) {
          try {
            await api.post(`/ajmtconfpapers/${paperId}/abstract-reviewers`, {
              reviewerNumber: reviewer.reviewerNumber,
              reviewerName: reviewer.reviewerName,
              reviewerEmail: reviewer.reviewerEmail,
            });
          } catch (err) {
            console.error("Error adding abstract reviewer:", err);
          }
        }
      }
    }

    setSuccess("Conf paper created successfully!");
    setTimeout(() => {
      onClose(true);
      resetForm();
    }, 1500);
  };

  const handleUpdate = async () => {
    const updates = {};
    Object.keys(formData).forEach((key) => {
      if (formData[key] !== originalData[key]) updates[key] = formData[key];
    });
    updates.authors = authors.filter((a) => a.authorName.trim());

    if (Object.keys(updates).length === 0 && !pdfFile) {
      setError("No changes detected");
      return;
    }

    await api.put(`/ajmtconfpapers/${paper._id}`, updates);

    if (pdfFile) {
      const pdfFormData = new FormData();
      pdfFormData.append("paperFile", pdfFile);
      await api.post(`/ajmtconfpapers/${paper._id}/upload-pdf`, pdfFormData);
    }

    for (const reviewer of reviewers) {
      try {
        // UPDATE EXISTING REVIEWER
        if (reviewer._id) {
          await api.put(
            `/ajmtconfpapers/${paper._id}/reviewers/${reviewer._id}`,
            reviewer,
          );
        }

        // ADD NEW REVIEWER
        else if (reviewer.reviewerName && reviewer.reviewerEmail) {
          await api.post(`/ajmtconfpapers/${paper._id}/reviewers`, {
            reviewerNumber: reviewer.reviewerNumber,
            reviewerName: reviewer.reviewerName,
            reviewerEmail: reviewer.reviewerEmail,
            dateOfSubmission: reviewer.dateOfSubmission,
            dateOfReceived: reviewer.dateOfReceived,
            reviewerScore: reviewer.reviewerScore,
            reviewerRemarks: reviewer.reviewerRemarks,
            reviewerComments: reviewer.reviewerComments,
          });
        }
      } catch (err) {
        console.error("Error saving reviewer:", err);
      }
    }

    for (const reviewer of abstractReviewers) {
      try {
        // UPDATE EXISTING ABSTRACT REVIEWER
        if (reviewer._id) {
          await api.put(
            `/ajmtconfpapers/${paper._id}/abstract-reviewers/${reviewer._id}`,
            reviewer,
          );
        }

        // ADD NEW ABSTRACT REVIEWER
        else if (reviewer.reviewerName && reviewer.reviewerEmail) {
          await api.post(`/ajmtconfpapers/${paper._id}/abstract-reviewers`, {
            reviewerNumber: reviewer.reviewerNumber,
            reviewerName: reviewer.reviewerName,
            reviewerEmail: reviewer.reviewerEmail,
            dateOfSubmission: reviewer.dateOfSubmission,
            dateOfReceived: reviewer.dateOfReceived,
            reviewerScore: reviewer.reviewerScore,
            reviewerRemarks: reviewer.reviewerRemarks,
            reviewerComments: reviewer.reviewerComments,
          });
        }
      } catch (err) {
        console.error("Error saving abstract reviewer:", err);
      }
    }

    setSuccess("Conf paper updated successfully!");
    setTimeout(() => onClose(true), 1500);
  };

  const openEmailPreview = (reviewer) => {
    setSelectedReviewer(reviewer);
    setEmailModalOpen(true);
  };

  const handleEmailSent = (reviewerNumber) => {
    const newReviewers = [...reviewers];
    const index = newReviewers.findIndex(
      (r) => r.reviewerNumber === reviewerNumber,
    );
    if (index !== -1) {
      newReviewers[index].emailSent = true;
      newReviewers[index].emailSentDate = new Date();
      setReviewers(newReviewers);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl max-w-6xl w-full my-8 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {isEditMode ? "Edit Conf Paper" : "New Conf Paper Entry"}
              </h2>
              <p className="text-sm text-gray-500 mt-1 tracking-wide">
                Research Management System
              </p>
              {isEditMode && hasChanges && (
                <p className="text-xs text-orange-600 mt-1 flex items-center">
                  <AlertCircle size={12} className="mr-1" />
                  You have unsaved changes
                </p>
              )}
            </div>
            <button
              onClick={() => onClose(false)}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 bg-gray-50 px-6 flex-shrink-0">
          <div className="flex space-x-8">
            {["basic", "authors", "abstractReviewers", "reviewers"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 border-b-2 font-medium text-sm transition ${
                  activeTab === tab
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-gray-600 hover:text-gray-800"
                }`}
              >
                {tab === "basic" && "Basic Information"}
                {tab === "authors" &&
                  `Authors (${authors.filter((a) => a.authorName.trim()).length})`}
                {tab === "abstractReviewers" &&
                  `Abstract Reviewers & Reviews (${abstractReviewers.length})`}
                {tab === "reviewers" &&
                  `Reviewers & Reviews (${reviewers.length})`}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded flex items-start">
              <AlertCircle size={18} className="mr-2 mt-0.5 flex-shrink-0" />
              <div>{error}</div>
            </div>
          )}
          {success && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded flex items-center">
              <Check className="mr-2" size={18} />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* BASIC INFO TAB */}
            {activeTab === "basic" && (
              <div className="space-y-6">
                {/* Unique ID / Final Paper No / Final Paper Received Date */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unique ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="uniqueId"
                      value={formData.uniqueId}
                      onChange={handleInputChange}
                      disabled={isEditMode}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 uppercase ${
                        isEditMode ? "bg-gray-100 cursor-not-allowed" : ""
                      } ${fieldErrors.uniqueId ? "border-red-500" : "border-gray-300"}`}
                      placeholder="e.g., AJMT2024-001"
                    />
                    {fieldErrors.uniqueId && (
                      <p className="mt-1 text-sm text-red-600">
                        {fieldErrors.uniqueId}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Final Paper No
                    </label>
                    <input
                      type="text"
                      name="finalPaperNo"
                      value={formData.finalPaperNo}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="Final paper number"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Final Paper Received Date
                    </label>
                    <input
                      type="date"
                      name="finalPaperReceivedDate"
                      value={formData.finalPaperReceivedDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Paper/Presentation Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Paper/Presentation Title{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="paperTitle"
                    value={formData.paperTitle}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 ${
                      fieldErrors.paperTitle
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                    placeholder="Enter the full title of the paper / presentation"
                  />
                  {fieldErrors.paperTitle && (
                    <p className="mt-1 text-sm text-red-600">
                      {fieldErrors.paperTitle}
                    </p>
                  )}
                </div>

                {/* Session No. & Title / Abstract Acceptance */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Session No. & Title{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="sessionNoTitle"
                      value={formData.sessionNoTitle}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 ${
                        fieldErrors.sessionNoTitle
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="Session number and title"
                    />
                    {fieldErrors.sessionNoTitle && (
                      <p className="mt-1 text-sm text-red-600">
                        {fieldErrors.sessionNoTitle}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Abstract Acceptance{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="abstractAcceptance"
                      value={formData.abstractAcceptance}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 ${
                        fieldErrors.abstractAcceptance
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                    {fieldErrors.abstractAcceptance && (
                      <p className="mt-1 text-sm text-red-600">
                        {fieldErrors.abstractAcceptance}
                      </p>
                    )}
                  </div>
                </div>

                {/* Abstract (no length limit) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Abstract
                  </label>
                  <textarea
                    name="abstractText"
                    value={formData.abstractText}
                    onChange={handleInputChange}
                    rows={10}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 resize-y"
                    placeholder="Paste or type the full abstract here..."
                  />
                </div>

                {/* PDF upload (kept as in AJMT Papers) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Research Paper PDF{" "}
                    {PDF_REQUIRED && !isEditMode && (
                      <span className="text-red-500">*</span>
                    )}
                  </label>

                  {/* Upload Box */}
                  <label className="cursor-pointer block">
                    <div
                      className={`border-2 border-dashed rounded-lg px-6 py-8 text-center hover:border-emerald-400 transition ${
                        fieldErrors.pdfFile
                          ? "border-red-500 bg-red-50"
                          : "border-gray-300"
                      }`}
                    >
                      <Upload
                        className="mx-auto text-gray-400 mb-2"
                        size={32}
                      />
                      <p className="text-gray-600 font-medium">
                        {pdfFileName || "Click to select PDF"}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Maximum file size: 10MB
                      </p>
                    </div>

                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  {fieldErrors.pdfFile && (
                    <p className="mt-1 text-sm text-red-600">
                      {fieldErrors.pdfFile}
                    </p>
                  )}

                  {isEditMode && pdfFileName && (
                    <button
                      type="button"
                      onClick={handleDownloadPaper}
                      className="mt-3 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition text-sm font-medium"
                    >
                      Download Paper
                    </button>
                  )}
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Abstract Date
                    </label>
                    <input
                      type="date"
                      name="abstractDate"
                      value={formData.abstractDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Manuscript Date
                    </label>
                    <input
                      type="date"
                      name="manuscriptDate"
                      value={formData.manuscriptDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plagiarism Date
                    </label>
                    <input
                      type="date"
                      name="plagiarismDate"
                      value={formData.plagiarismDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plagiarism Checked On Date
                    </label>
                    <input
                      type="date"
                      name="plagiarismCheckedOnDate"
                      value={formData.plagiarismCheckedOnDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Plagiarism / Grammar / AI / Remarks */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plagiarism %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      name="plagiarismPercentage"
                      value={formData.plagiarismPercentage}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      placeholder="15"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Grammar Quality %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      name="grammarQualityPercentage"
                      value={formData.grammarQualityPercentage}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      placeholder="85"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      AI Plagiarism %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      name="aiPlagiarismPercentage"
                      value={formData.aiPlagiarismPercentage}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                      placeholder=""
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Plagiarism Remarks
                    </label>
                    <select
                      name="plagiarismRemarks"
                      value={formData.plagiarismRemarks}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">Select</option>
                      {PLAGIARISM_REMARK_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Status / Manuscript Received Date / Copyright Received */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Manuscript Received Date
                    </label>
                    <input
                      type="date"
                      name="manuscriptReceivedDate"
                      value={formData.manuscriptReceivedDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Copyright Received
                    </label>
                    <select
                      name="copyrightReceived"
                      value={formData.copyrightReceived}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                </div>

                {/* Organization approval */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Organization Approved
                    </label>
                    <select
                      name="organizationApproved"
                      value={formData.organizationApproved}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Organization Approved Date
                    </label>
                    <input
                      type="date"
                      name="organizationApprovedDate"
                      value={formData.organizationApprovedDate}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Organization Approval of Journal
                    </label>
                    <select
                      name="organizationApprovalOfJournal"
                      value={formData.organizationApprovalOfJournal}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Remarks
                  </label>
                  <textarea
                    name="remarks"
                    value={formData.remarks}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                    placeholder="Any additional notes..."
                  />
                </div>
              </div>
            )}
            {/* AUTHORS TAB */}
            {activeTab === "authors" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Authors (
                      {authors.filter((a) => a.authorName.trim()).length})
                    </h3>

                    <button
                      type="button"
                      onClick={handlePreviewAuthorsEmail}
                      className="px-3 py-1.5 text-xs bg-gray-700 text-white rounded"
                    >
                      Preview Email
                    </button>

                    <button
                      type="button"
                      onClick={handleSendAuthorsEmail}
                      className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded"
                    >
                      Send Email
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={addAuthor}
                    className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Author
                  </button>
                </div>

                {fieldErrors.authors && (
                  <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
                    {fieldErrors.authors}
                  </div>
                )}

                <div className="space-y-4">
                  {authors.map((author, index) => (
                    <div
                      key={index}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-sm font-semibold text-gray-700">
                          Author {index + 1}
                        </span>
                        {authors.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAuthor(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={author.authorName}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorName",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Author Name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Email
                          </label>
                          <input
                            type="email"
                            value={author.authorEmail}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorEmail",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Author Email"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Author Institution/Orgnization
                          </label>
                          <input
                            type="text"
                            value={author.authorInstitution}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorInstitution",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="University Name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            value={author.authorCity}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorCity",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="City Name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Address
                          </label>
                          <input
                            type="text"
                            value={author.authorAddress}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorAddress",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Full Address"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Phone
                          </label>
                          <input
                            type="text"
                            value={author.authorPhone}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorPhone",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Phone No"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Country
                          </label>
                          <input
                            type="text"
                            value={author.authorCountry || ""}
                            onChange={(e) =>
                              handleAuthorChange(
                                index,
                                "authorCountry",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Country"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* ABSTRACT REVIEWERS TAB (abstract only - no PDF is sent) */}
            {activeTab === "abstractReviewers" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Abstract Reviewers ({abstractReviewers.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addAbstractReviewer}
                    className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Abstract Reviewer
                  </button>
                </div>

                {!isEditMode && (
                  <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg text-sm">
                    💡 Save the conf paper first before sending the abstract to reviewers. Only the abstract text is sent, no PDF.
                  </div>
                )}

                <div className="space-y-4">
                  {abstractReviewers.map((reviewer, index) => (
                    <div
                      key={index}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-700">
                            Abstract Reviewer {reviewer.reviewerNumber}
                          </span>
                          {reviewer.emailSent && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                              ✓ Email Sent
                            </span>
                          )}
                          {reviewer.reviews && reviewer.reviews.length > 0 && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                              {reviewer.reviews.length} Review
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAbstractReviewer(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={reviewer.reviewerName}
                            onChange={(e) =>
                              handleAbsReviewerChange(
                                index,
                                "reviewerName",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Reviewer Name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Email <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            value={reviewer.reviewerEmail}
                            onChange={(e) =>
                              handleAbsReviewerChange(
                                index,
                                "reviewerEmail",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Reviewer Email"
                          />
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {isEditMode && paper && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {/* Send Email Button */}
                          <button
                            type="button"
                            onClick={() => openAbsEmailPreview(reviewer)}
                            disabled={
                              !reviewer.reviewerName || !reviewer.reviewerEmail
                            }
                            className="flex items-center justify-center py-2 px-4 rounded font-medium text-sm transition border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {reviewer.emailSent ? (
                              <>
                                <Check className="mr-2" size={16} />
                                Email Sent
                              </>
                            ) : (
                              <>
                                <Eye className="mr-2" size={16} />
                                Preview & Send Abstract
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleAbsReviewFields(index)}
                            className="flex items-center justify-center py-2 px-4 rounded font-medium text-sm transition border-2 border-purple-600 text-purple-600 hover:bg-purple-50"
                          >
                            <FileText className="mr-2" size={16} />
                            Add Review
                          </button>
                        </div>
                      )}

                      {showAbsReviewFields[index] === true && (
                        <div className="mt-4 border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Date of Submission */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Date of Submission
                            </label>
                            <input
                              type="date"
                              value={reviewer.dateOfSubmission || ""}
                              onChange={(e) =>
                                handleAbsReviewerChange(
                                  index,
                                  "dateOfSubmission",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            />
                          </div>

                          {/* Date of Received */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Date of Received
                            </label>
                            <input
                              type="date"
                              value={reviewer.dateOfReceived || ""}
                              onChange={(e) =>
                                handleAbsReviewerChange(
                                  index,
                                  "dateOfReceived",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            />
                          </div>

                          {/* Reviewer Score */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Reviewer Score
                            </label>
                            <input
                              type="text"
                              value={reviewer.reviewerScore || ""}
                              onChange={(e) =>
                                handleAbsReviewerChange(
                                  index,
                                  "reviewerScore",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              placeholder="Enter score"
                            />
                          </div>

                          {/* Reviewer Remarks */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Reviewer Remarks
                            </label>
                            <input
                              type="text"
                              value={reviewer.reviewerRemarks || ""}
                              onChange={(e) =>
                                handleAbsReviewerChange(
                                  index,
                                  "reviewerRemarks",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              placeholder="Enter remarks"
                            />
                          </div>

                          {/* Reviewer Comments */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Reviewer Comments
                            </label>
                            <input
                              type="text"
                              value={reviewer.reviewerComments || ""}
                              onChange={(e) =>
                                handleAbsReviewerChange(
                                  index,
                                  "reviewerComments",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              placeholder="Enter comments"
                            />
                          </div>
                        </div>
                      )}

                      {!isEditMode &&
                        reviewer.reviewerName &&
                        reviewer.reviewerEmail && (
                          <div className="text-xs text-gray-500 italic">
                            Save the paper to enable email and review features
                          </div>
                        )}
                    </div>
                  ))}

                  {abstractReviewers.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Mail size={48} className="mx-auto mb-2 text-gray-400" />
                      <p>No abstract reviewers added yet</p>
                      <p className="text-sm">
                        Click "Add Abstract Reviewer" to get started
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* REVIEWERS TAB */}
            {activeTab === "reviewers" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Reviewers ({reviewers.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addReviewer}
                    className="text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Reviewer
                  </button>
                </div>

                {!isEditMode && (
                  <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg text-sm">
                    💡 Save the conf paper first before sending emails to reviewers
                  </div>
                )}

                <div className="space-y-4">
                  {reviewers.map((reviewer, index) => (
                    <div
                      key={index}
                      className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-700">
                            Reviewer {reviewer.reviewerNumber}
                          </span>
                          {reviewer.emailSent && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                              ✓ Email Sent
                            </span>
                          )}
                          {reviewer.reviews && reviewer.reviews.length > 0 && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                              {reviewer.reviews.length} Review
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeReviewer(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={reviewer.reviewerName}
                            onChange={(e) =>
                              handleReviewerChange(
                                index,
                                "reviewerName",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Reviewer Name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Email <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="email"
                            value={reviewer.reviewerEmail}
                            onChange={(e) =>
                              handleReviewerChange(
                                index,
                                "reviewerEmail",
                                e.target.value,
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
                            placeholder="Reviewer Email"
                          />
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {isEditMode && paper && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {/* Send Email Button */}
                          <button
                            type="button"
                            onClick={() => openEmailPreview(reviewer)}
                            disabled={
                              !reviewer.reviewerName || !reviewer.reviewerEmail
                            }
                            className="flex items-center justify-center py-2 px-4 rounded font-medium text-sm transition border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {reviewer.emailSent ? (
                              <>
                                <Check className="mr-2" size={16} />
                                Email Sent
                              </>
                            ) : (
                              <>
                                <Eye className="mr-2" size={16} />
                                Preview & Send Email
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleReviewFields(index)}
                            className="flex items-center justify-center py-2 px-4 rounded font-medium text-sm transition border-2 border-purple-600 text-purple-600 hover:bg-purple-50"
                          >
                            <FileText className="mr-2" size={16} />
                            Add Review
                          </button>
                        </div>
                      )}

                      {showReviewFields[index] === true && (
                        <div className="mt-4 border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Date of Submission */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Date of Submission
                            </label>
                            <input
                              type="date"
                              value={reviewer.dateOfSubmission || ""}
                              onChange={(e) =>
                                handleReviewerChange(
                                  index,
                                  "dateOfSubmission",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            />
                          </div>

                          {/* Date of Received */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Date of Received
                            </label>
                            <input
                              type="date"
                              value={reviewer.dateOfReceived || ""}
                              onChange={(e) =>
                                handleReviewerChange(
                                  index,
                                  "dateOfReceived",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                            />
                          </div>

                          {/* Reviewer Score */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Reviewer Score
                            </label>
                            <input
                              type="text"
                              value={reviewer.reviewerScore || ""}
                              onChange={(e) =>
                                handleReviewerChange(
                                  index,
                                  "reviewerScore",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              placeholder="Enter score"
                            />
                          </div>

                          {/* Reviewer Remarks */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Reviewer Remarks
                            </label>
                            <input
                              type="text"
                              value={reviewer.reviewerRemarks || ""}
                              onChange={(e) =>
                                handleReviewerChange(
                                  index,
                                  "reviewerRemarks",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              placeholder="Enter remarks"
                            />
                          </div>

                          {/* Reviewer Comments */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Reviewer Comments
                            </label>
                            <input
                              type="text"
                              value={reviewer.reviewerComments || ""}
                              onChange={(e) =>
                                handleReviewerChange(
                                  index,
                                  "reviewerComments",
                                  e.target.value,
                                )
                              }
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              placeholder="Enter comments"
                            />
                          </div>
                        </div>
                      )}

                      {!isEditMode &&
                        reviewer.reviewerName &&
                        reviewer.reviewerEmail && (
                          <div className="text-xs text-gray-500 italic">
                            Save the paper to enable email and review features
                          </div>
                        )}
                    </div>
                  ))}

                  {reviewers.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Mail size={48} className="mx-auto mb-2 text-gray-400" />
                      <p>No reviewers added yet</p>
                      <p className="text-sm">
                        Click "Add Reviewer" to get started
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </form>
        </div>

        {/* FOOTER */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 flex justify-between items-center flex-shrink-0">
          <button
            type="button"
            onClick={() => onClose(false)}
            disabled={loading}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-100 transition uppercase text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Discard
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={loading}
            className="bg-emerald-600 text-white px-8 py-2 rounded hover:bg-emerald-700 transition disabled:bg-emerald-300 disabled:cursor-not-allowed flex items-center text-sm font-medium"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 animate-spin" size={18} />
                Saving...
              </>
            ) : (
              "Save AJMT Conf Paper"
            )}
          </button>
        </div>
      </div>

      {showEmailPreview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40">
          <div className="bg-white w-[800px] max-h-[80vh] overflow-y-auto rounded-lg shadow-xl">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="font-semibold">Authors Email Preview</h3>

              <button onClick={() => setShowEmailPreview(false)}>
                <X size={18} />
              </button>
            </div>

            <div
              ref={editableRef} // <--- Attach the ref here
              contentEditable={true} // <--- Makes it editable
              className="p-4 bg-gray-50 border rounded min-h-[400px] overflow-y-auto outline-none focus:ring-2 focus:ring-blue-500"
              dangerouslySetInnerHTML={{ __html: emailPreviewHtml }}
            />

            <div className="flex justify-end gap-3 p-4 border-t">
              <button
                type="button"
                onClick={() => setShowEmailPreview(false)}
                className="px-4 py-2 border rounded"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleSendAuthorsEmail}
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                Send Email
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Email Preview Modal */}

      {selectedAbsReviewer && (
        <AbstractEmailPreviewModal
          isOpen={absEmailModalOpen}
          onClose={() => {
            setAbsEmailModalOpen(false);
            setSelectedAbsReviewer(null);
          }}
          reviewer={selectedAbsReviewer}
          uniqueId={formData.uniqueId}
          paperId={paper?._id}
          paperTitle={formData.paperTitle}
          sessionNoTitle={formData.sessionNoTitle}
          abstractDate={formData.abstractDate}
          abstractText={formData.abstractText}
          abstractUnsaved={
            !isEditMode ||
            (originalData?.abstractText ?? "") !== formData.abstractText
          }
          onEmailSent={handleAbsEmailSent}
        />
      )}

      {selectedReviewer && (
        <ConfEmailPreviewModal
          isOpen={emailModalOpen}
          onClose={() => {
            setEmailModalOpen(false);
            setSelectedReviewer(null);
          }}
          reviewer={selectedReviewer}
          uniqueId={formData.uniqueId}
          manuscriptReceivedDate={formData.manuscriptReceivedDate}
          paperId={paper?._id}
          paperTitle={formData.paperTitle}
          paperSubject={formData.sessionNoTitle}
          authorNames={authors
            .map((a) => a.authorName)
            .filter(Boolean)
            .join(", ")}
          onEmailSent={handleEmailSent}
          plagiarismPercentage={formData.plagiarismPercentage}
        />
      )}
    </div>
  );
};

export default AJMTConfPaperModal;