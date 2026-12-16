import express from "express";
import {
  createEvent,
  deleteEvent,
  fetchAllEvents,
  fetchPublishedEvents,
  updateEvent,
} from "../controllers/event.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const eventRouter = express.Router();

// Public
eventRouter.get("/", fetchPublishedEvents);

// Admin
eventRouter.get("/all", verifyJWT, fetchAllEvents);
eventRouter.post("/", verifyJWT, upload.single("file"), createEvent);
eventRouter.patch("/:id", verifyJWT, upload.single("file"), updateEvent);
eventRouter.delete("/:id", verifyJWT, deleteEvent);

export { eventRouter };
