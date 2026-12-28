const mongoose = require("mongoose");
const Review = require("../models/Review");
const Student = require("../models/Student");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

function summarizeReviews(reviews) {
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(1),
        )
      : 0;
  const fiveStarCount = reviews.filter((r) => r.rating === 5).length;

  return { averageRating, totalReviews, fiveStarCount };
}

/**
 * POST /api/reviews
 * Submit a rating (1-5) and comment for another student.
 */
const createReview = asyncHandler(async (req, res) => {
  const { reviewedStudentId, rating, comment, skill = "" } = req.body;

  if (!mongoose.Types.ObjectId.isValid(reviewedStudentId)) {
    throw new ApiError(400, "Invalid reviewedStudentId format.");
  }

  if (reviewedStudentId.toString() === req.user._id.toString()) {
    throw new ApiError(400, "Students cannot review themselves.");
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, "Rating must be an integer between 1 and 5.");
  }

  const targetStudent = await Student.findById(reviewedStudentId);
  if (!targetStudent) {
    throw new ApiError(404, "Reviewed student not found.");
  }

  const review = await Review.create({
    reviewerId: req.user._id,
    reviewedStudentId,
    skill: String(skill || "").trim(),
    rating: numericRating,
    comment: comment.trim(),
  });

  const populated = await Review.findById(review._id)
    .populate("reviewerId", "fullName department profilePicture")
    .populate("reviewedStudentId", "fullName department profilePicture");

  res.status(201).json({
    success: true,
    message: "Review submitted successfully.",
    review: populated,
  });
});

/**
 * GET /api/reviews
 * Fetch community reviews or reviews filtered by studentId / mine.
 */
const getAllReviews = asyncHandler(async (req, res) => {
  const { studentId, mine } = req.query;
  const filter = {};

  if (studentId) {
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      throw new ApiError(400, "Invalid studentId format.");
    }
    filter.reviewedStudentId = studentId;
  } else if (mine === "true" && req.user) {
    filter.reviewedStudentId = req.user._id;
  }

  const reviews = await Review.find(filter)
    .populate("reviewerId", "fullName department profilePicture")
    .populate("reviewedStudentId", "fullName department profilePicture")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    ...summarizeReviews(reviews),
    reviews,
  });
});

/**
 * GET /api/reviews/:studentId
 * Fetch all reviews and average rating for a specific student.
 */
const getReviewsByStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const student = await Student.findById(studentId).select("fullName department");
  if (!student) {
    throw new ApiError(404, "Student not found.");
  }

  const reviews = await Review.find({ reviewedStudentId: studentId })
    .populate("reviewerId", "fullName department profilePicture")
    .populate("reviewedStudentId", "fullName department profilePicture")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    student,
    ...summarizeReviews(reviews),
    reviews,
  });
});

/**
 * DELETE /api/reviews/:id
 * Delete a review authored by the authenticated student.
 */
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, "Review not found.");
  }

  if (review.reviewerId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this review.");
  }

  await review.deleteOne();

  res.status(200).json({
    success: true,
    message: "Review deleted successfully.",
  });
});

module.exports = {
  createReview,
  getAllReviews,
  getReviewsByStudent,
  deleteReview,
};
