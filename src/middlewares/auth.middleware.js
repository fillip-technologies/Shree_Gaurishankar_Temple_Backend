import { envConfig } from "../config/env.config.js";
import { HTTP_STATUS } from "../constants/httpStatus.constants.js";
import { Admin } from "../models/auth.model.js";
import ApiError from "../utils/ApiError.js";
import jwt from "jsonwebtoken";

export const verifyJWT = async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken;
    if (!token || token.trim() === "")
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, "Not authorized");
    const decoded = jwt.verify(token, envConfig.ACCESS_TOKEN_SECRET);
    // The session must still exist for this admin (it is removed when the
    // same device logs in again or the oldest sessions are trimmed).
    const hasSession =
      decoded.sessionId &&
      (await Admin.exists({
        _id: decoded._id,
        "sessions.sessionId": decoded.sessionId,
      }));
    if (!hasSession)
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, "Not authorized");
    req.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
};
