const express = require('express');
const router = express.Router();
const { uploadPaperPDF, handleUploadError, uploadExcel } = require('../middleware/upload');
const { protect, authorize } = require('../middleware/auth');
const { checkPermission } = require("../middleware/permissions");

const {
  getAllPapers,
  getPaperById,
  createPaper,
  updatePaper,
  deletePaper,
  uploadPaperPDF: uploadPDF,
  sendReviewerEmail,
  addAuthor,
  updateAuthor,
  deleteAuthor,
  addReviewer,
  updateReviewer,
  deleteReviewer,
  downloadPaper,
  sendAuthorsEmail,
  addAbstractReviewer,
  updateAbstractReviewer,
  deleteAbstractReviewer,
  sendAbstractReviewerEmail,
} = require('../controllers/ajmtConfPaperController');

const {
  importAJMTConfPapers
} = require("../controllers/excelUpload/excelAJMTConfController");

router.use(protect);
router.use(checkPermission("ajmtConfPapers"));


router.post(
  '/import-excel',                 
  authorize('ADMIN'),       
  uploadExcel,
  handleUploadError,
  importAJMTConfPapers
);

// Main Paper Routes
router.route('/')
  .get(getAllPapers)      
  .post(uploadPaperPDF, handleUploadError, createPaper);  

router.route('/:id')
  .get(getPaperById)      
  .put(updatePaper)       
  .delete(deletePaper);   

// File Upload Routes
router.route('/:id/upload-pdf')
  .post(uploadPaperPDF, handleUploadError, uploadPDF);  

// Email Routes
router.route('/:id/send-email/:reviewerNumber')
  .post(sendReviewerEmail);  

// Author Routes
router.route('/:id/authors')
  .post(addAuthor);      

router.route('/:id/authors/:authorId')
  .put(updateAuthor)      
  .delete(deleteAuthor);  

// Reviewer Routes
router.route('/:id/reviewers')
  .post(addReviewer);     

router.route('/:id/reviewers/:reviewerId')
  .put(updateReviewer)   
  .delete(deleteReviewer);

// Abstract Reviewer Routes (abstract only, no PDF)
router.route('/:id/abstract-reviewers')
  .post(addAbstractReviewer);

router.route('/:id/abstract-reviewers/:reviewerId')
  .put(updateAbstractReviewer)
  .delete(deleteAbstractReviewer);

router.route('/:id/send-abstract-email/:reviewerNumber')
  .post(sendAbstractReviewerEmail);

router.route('/:id/download')
  .get(downloadPaper);

router.post('/:id/send-authors-email', sendAuthorsEmail);
  
module.exports = router;