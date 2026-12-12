import aj from "../config/arcjet.config.js";
import {HTTP_STATUS} from "../utils/constants.js";

const arcjetMiddleware = async (req, res, next) => {
  try{
    const decision = await aj.protect(req, {requested: 1});  

    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        return res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
          success: false,
          message: "Too many requests"
        })
      } else if (decision.reason.isBot()) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: "Bot not allowed"
        })
      }

      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: "Access denied"
      })    
    }

    next();
  }catch (err) {
    console.log(`Arcject Middleware error: ${err}`);
    next(err);
  }
}

export default arcjetMiddleware;