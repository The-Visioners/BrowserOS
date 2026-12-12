import User from '../models/user.models.js';
import {HTTP_STATUS} from "../utils/constants.js";
import {verifyToken} from "../utils/helpers.js";

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({ success: false, message: 'Not authorized, no token provided' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({ success: false, message: 'Not authorized, user not found' });
    }

    next();
  } catch (error) {
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({ sucess: false, message: 'Not authorized, invalid or expired token' });
  }
};
