import { HTTP_STATUS } from "../constants/httpStatus.constants.js";
import { Event } from "../models/event.models.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  deleteFromCloudinary,
  uploadToCloudinary,
} from "../utils/cloudinary.js";

const TEXT_FIELDS = [
  "title",
  "dateLabel",
  "description",
  "link",
  "tithi",
  "sunrise",
  "sunset",
  "nakshatra",
  "yoga",
];

// Builds the fields to save from a multipart/JSON body. Only fields that were sent are returned.
const pickEventFields = (body = {}) => {
  const fields = {};

  for (const key of TEXT_FIELDS) {
    if (body[key] !== undefined) fields[key] = String(body[key]).trim();
  }

  if (body.eventDate !== undefined) {
    if (!body.eventDate) {
      fields.eventDate = null;
    } else {
      const parsed = new Date(body.eventDate);
      if (Number.isNaN(parsed.getTime()))
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Invalid event date");
      fields.eventDate = parsed;
    }
  }

  if (body.isPublished !== undefined) {
    fields.isPublished = body.isPublished === true || body.isPublished === "true";
  }

  return fields;
};

// Upcoming dated events first (soonest first), then undated ones, newest first.
const sortEvents = (events) =>
  events.sort((a, b) => {
    if (a.eventDate && b.eventDate) return new Date(a.eventDate) - new Date(b.eventDate);
    if (a.eventDate) return -1;
    if (b.eventDate) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

// Public: published events for the website
export const fetchPublishedEvents = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Hide events whose date has passed; undated events stay visible.
  const events = await Event.find({
    isPublished: true,
    $or: [{ eventDate: null }, { eventDate: { $gte: startOfToday } }],
  }).lean();

  return res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, sortEvents(events), "Events fetched successfully"));
});

// Admin: every event, including drafts and past ones
export const fetchAllEvents = asyncHandler(async (req, res) => {
  const events = await Event.find().lean();

  return res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, sortEvents(events), "Events fetched successfully"));
});

export const createEvent = asyncHandler(async (req, res) => {
  const fields = pickEventFields(req.body);

  if (!fields.title)
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Event title is required");

  if (req.file) {
    const uploaded = await uploadToCloudinary(req.file.buffer, "events");
    fields.imageUrl = uploaded.secure_url;
    fields.publicId = uploaded.public_id;
  }

  const event = await Event.create({ ...fields, admin: req.user?._id });

  return res
    .status(HTTP_STATUS.CREATED)
    .json(new ApiResponse(HTTP_STATUS.CREATED, event, "Event created successfully"));
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(HTTP_STATUS.NOT_FOUND, "Event not found");

  const fields = pickEventFields(req.body);
  if (fields.title === "")
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Event title is required");

  const oldPublicId = event.publicId;

  if (req.file) {
    const uploaded = await uploadToCloudinary(req.file.buffer, "events");
    fields.imageUrl = uploaded.secure_url;
    fields.publicId = uploaded.public_id;
  }

  Object.assign(event, fields, { admin: req.user?._id });
  await event.save();

  // Remove the replaced image only after the new one is saved
  if (req.file && oldPublicId) {
    await deleteFromCloudinary(oldPublicId);
  }

  return res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, event, "Event updated successfully"));
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(HTTP_STATUS.NOT_FOUND, "Event not found");

  if (event.publicId) await deleteFromCloudinary(event.publicId);
  await event.deleteOne();

  return res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, null, "Event deleted successfully"));
});
