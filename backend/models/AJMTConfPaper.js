const mongoose = require("mongoose");

// Sub-schema for Author
const authorSchema = new mongoose.Schema({
  authorName: { type: String, trim: true },
  authorAddress: { type: String, trim: true },
  authorCity: { type: String, trim: true },
  authorInstitution: { type: String, trim: true },
  authorEmail: { type: String, trim: true, lowercase: true },
  authorPhone: { type: String, trim: true },
  authorCountry: { type: String, trim: true },
});

// Sub-schema for Reviewer
const reviewerSchema = new mongoose.Schema({
  reviewerNumber: { type: Number },
  reviewerName: { type: String, trim: true },
  reviewerEmail: { type: String, trim: true, lowercase: true },
  emailSent: { type: Boolean, default: false },
  emailSentDate: { type: Date },

  dateOfSubmission: { type: Date },
  dateOfReceived: { type: Date },
  reviewerScore: { type: String, trim: true },
  reviewerRemarks: { type: String, trim: true },
  reviewerComments: { type: String, trim: true },
});

// "" is allowed in the Yes/No style enums so a user can clear a dropdown while editing
const YES_NO = ["Yes", "No", ""];

// Main AJMT Conf Paper Schema
const ajmtConfPaperSchema = new mongoose.Schema(
  {
    // Identification
    uniqueId: { type: String, trim: true, uppercase: true },
    finalPaperNo: { type: String, trim: true },
    finalPaperReceivedDate: { type: Date },

    // Paper / Presentation
    paperTitle: { type: String, trim: true }, // "Paper/Presentation Title"
    sessionNoTitle: { type: String, trim: true }, // "Session No. & Title"
    abstractAcceptance: { type: String, enum: YES_NO },
    abstractText: { type: String }, // large free text, no length limit

    // Paper PDF
    paperFile: { type: String },
    paperFileName: { type: String },
    paperFileSize: { type: Number },
    paperUploadDate: { type: Date },

    // Dates
    abstractDate: { type: Date },
    manuscriptDate: { type: Date },
    plagiarismDate: { type: Date },
    plagiarismCheckedOnDate: { type: Date },

    // Plagiarism / quality
    plagiarismPercentage: { type: Number, default: 0 },
    grammarQualityPercentage: { type: Number, default: 0 },
    aiPlagiarismPercentage: { type: Number, default: 0 },
    plagiarismRemarks: {
      type: String,
      enum: [
        "Acceptable",
        "Minor Revision",
        "High Plagiarism",
        "High AI Content",
        "",
      ],
    },

    // Status
    status: {
      type: String,
      enum: [
        "Draft",
        "Manuscript Received",
        "Under Review",
        "Manuscript Accepted",
        "Manuscript Rejected",
        "Manuscript for Publication",
        "Manuscript for Presentation",
        "Withdrawn",
      ],
      default: "Draft",
    },
    manuscriptReceivedDate: { type: Date },
    copyrightReceived: { type: String, enum: YES_NO },

    // Organization approval
    organizationApproved: { type: String, enum: YES_NO },
    organizationApprovedDate: { type: Date },
    organizationApprovalOfJournal: { type: String, enum: YES_NO },

    remarks: { type: String, trim: true },

    authors: [authorSchema], // optional, can be an empty array
    reviewers: [reviewerSchema], // optional, no max limit enforced here
    abstractReviewers: [reviewerSchema], // reviewers who receive the abstract only (no PDF)
  },
  {
    timestamps: true,
  }
);

// Indexes kept for performance, but they don't block null data
ajmtConfPaperSchema.index({ paperTitle: "text", sessionNoTitle: "text" });
ajmtConfPaperSchema.index({ abstractDate: -1 });
ajmtConfPaperSchema.index({ status: 1 });

// Helper methods
ajmtConfPaperSchema.methods.getAbstractReviewerByNumber = function (reviewerNumber) {
  return this.abstractReviewers.find(
    (r) => r.reviewerNumber === parseInt(reviewerNumber)
  );
};

ajmtConfPaperSchema.methods.getReviewerByNumber = function (reviewerNumber) {
  return this.reviewers.find(
    (r) => r.reviewerNumber === parseInt(reviewerNumber)
  );
};

const AJMTConfPaper = mongoose.model("AJMTConfPaper", ajmtConfPaperSchema);

module.exports = AJMTConfPaper;
