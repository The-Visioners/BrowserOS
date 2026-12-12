import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import {JWT_SECRET} from "../config/env.config.js";
import crypto from "crypto";

export const generateToken = (userId, time, sessionId=null) => {
  const token = jwt.sign({ id: userId, sessionId }, JWT_SECRET, {
    expiresIn: time,
  });
  return token;
};

export const verifyToken = (token) => {
  const decoded = jwt.verify(token, JWT_SECRET);
  return decoded;
}

export const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const hashString = async (password, factor=10) => {
  const salt = await bcrypt.genSalt(factor);
  const hashedString = await bcrypt.hash(password, salt);
  return hashedString;
}

export const comparePassword = async (password, userPassword) => {
  const response = await bcrypt.compare(password, userPassword);
  return response;
}