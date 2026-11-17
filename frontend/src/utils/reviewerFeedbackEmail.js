// Builds the "Reviewer comments" email that is sent to the authors.
// Only reviewers whose review has been SAVED (persisted in the DB) are included.

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const nl2br = (value = "") => escapeHtml(value).replace(/\r?\n/g, "<br/>");

// A reviewer counts as "responded" once at least one review field is saved.
export const hasSavedReview = (r) =>
  Boolean(
    (r?.reviewerScore && String(r.reviewerScore).trim()) ||
      (r?.reviewerRemarks && String(r.reviewerRemarks).trim()) ||
      (r?.reviewerComments && String(r.reviewerComments).trim()),
  );

export const getRespondedReviewers = (savedReviewers = []) =>
  savedReviewers
    .filter(hasSavedReview)
    .sort((a, b) => (a.reviewerNumber || 0) - (b.reviewerNumber || 0));

const label = (r, i) => `Reviewer ${r.reviewerNumber || i + 1}`;
const displayName = (r, i) => label(r, i);

export const buildReviewerFeedbackEmail = ({ reviewers, uniqueId, paperTitle }) => {
  const list = getRespondedReviewers(reviewers);
  const multiple = list.length > 1;

  const names = list.map(displayName).join(", ");

  const scores = list
    .filter((r) => r.reviewerScore)
    .map((r, i) =>
      multiple ? `${label(r, i)} Score - ${escapeHtml(r.reviewerScore)}` : escapeHtml(r.reviewerScore),
    )
    .join(", ");

  const remarksList = list
    .filter((r) => r.reviewerRemarks)
    .map((r, i) =>
      multiple ? `${label(r, i)} - ${escapeHtml(r.reviewerRemarks)}` : escapeHtml(r.reviewerRemarks),
    )
    .join(", ");

  const comments = list
    .filter((r) => r.reviewerComments)
    .map((r, i) =>
      multiple
        ? `<b>${label(r, i)}:</b> ${nl2br(r.reviewerComments)}`
        : nl2br(r.reviewerComments),
    )
    .join("<br/>");

  const subject = `${names} Comments of your Paper Submitted`;

  const intro = multiple
    ? `Your paper has been sent for peer review, and the review reports from <b>${escapeHtml(names)}</b> have been received. The details are provided below:`
    : `Your paper has been sent for peer review, and the review report from <b>${escapeHtml(names)}</b> has been received. The details are provided below: <br/>,`;

  const evaluation = multiple ? "the reviewers' evaluation" : "the reviewer's evaluation";

  const html = [
    `<p>Dear Author(s),</p>`,
    `<p>${intro}</p>`,
    `<p>`,
    `<b>Paper ID:</b> ${escapeHtml(uniqueId)}<br/>`,
    `<b>Paper Title:</b> ${escapeHtml(paperTitle)}<br/>`,
    `<b>Reviewer Score:</b> ${scores || "NA"}<br/>`,
    `<b>Reviewer Remarks:</b> ${remarksList || "NA"}<br/>`,
    `<b>Reviewer Comments / Suggestions:</b> ${comments ? "<br/>" + comments : "NA"}`,
    `</p>`,
    `<br/>`,
    `<p>Based on ${evaluation}, we confirm that your paper is <b>${remarksList || "NA"}</b>.</p>`,
    `<p>We kindly request you to review the comments and suggestions given by the reviewer. Make the necessary revisions (if required) to your manuscript and resubmit the revised paper for further processing.</p>`,
    `<p>This information is provided for your reference. You may log in to the journal website to view the status of your submitted paper.</p>`,
    `<p>We also encourage you to subscribe to the journal or recommend it to your institution to support the dissemination of quality research and scholarly work.</p>`,
    `<br/>`,
    `<p>Thank you for your submission.</p>`,
    `<p>Yours sincerely,<br/>`,
    `<br/>`,
    `<b>Dr. A. Madhava Rao (Assistant Editor)<br/>`,
    `ARAI Journal of Mobility Technology<br/>`,
    `Knowledge Centre, ARAI, Kothrud<br/>`,
    `Tel: 020-6762-1126</b></p>`,


  ].join("");

  return { subject, html };
};
