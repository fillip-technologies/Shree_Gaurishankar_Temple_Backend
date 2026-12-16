import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    title: {
      type: String,
      trim: true,
      required: true,
    },
    // Text shown on the card, e.g. "Date to be announced" or "During Shravan"
    dateLabel: {
      type: String,
      trim: true,
      default: "Date to be announced",
    },
    // Real date, when known. Used for sorting and for the Panchang card's day/month.
    eventDate: {
      type: Date,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    imageUrl: {
      type: String,
      default: "",
    },
    publicId: {
      type: String,
      default: "",
    },
    // Optional "Read More" link
    link: {
      type: String,
      trim: true,
      default: "",
    },
    // Panchang details shown beside the event carousel
    tithi: { type: String, trim: true, default: "" },
    sunrise: { type: String, trim: true, default: "" },
    sunset: { type: String, trim: true, default: "" },
    nakshatra: { type: String, trim: true, default: "" },
    yoga: { type: String, trim: true, default: "" },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export const Event = mongoose.model("Event", eventSchema);
