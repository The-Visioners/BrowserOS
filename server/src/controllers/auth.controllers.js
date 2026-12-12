import User from "../models/user.models.js";
import {generateToken, verifyToken, hashString, hashToken, comparePassword} from "../utils/helpers.js";
import {HTTP_STATUS} from "../utils/constants.js";
import mongoose from "mongoose";
import Session from "../models/session.models.js";

export const registerUser = async (req, res, next) => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  
  try{
    const {fullname, username, email, password, dob, role} = req.body;

    if(!username || !email || !password || !dob){
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: "Please provide all the required informations correctly"
      });
    }

    const existingUser = await User.findOne({email});
    if(existingUser){
      return res.status(HTTP_STATUS.CONFLICT).json({
        success: false,
        message: "User already exists, please login"
      });
    }

    const user = await User.create({
      fullname,
      username,
      email: email.toLowerCase(),
      password: await hashString(password),
      dob: dob
    });

    const refreshToken = generateToken(user._id, "7d");

    const session = await Session.create({
      user: user._id,
      token: await hashToken(refreshToken),
      ip: req.ip,
      userAgent: req.headers["user-agent"]
    });
    
    const accessToken = generateToken(user._id, "15m",session._id);
    
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      securely: true,
      sameSite: "strict",
      maxAge: 7*24*60*60*1000
    });

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: "User created successfully",
      data: {
        token: accessToken,
        user: {
          id: user._id,
          fullname: user.fullname,
          username: user.username,
          dob: user.dob
        }
      }
    });

    await mongoSession.commitTransaction();
    
  } catch(err){
    await mongoSession.abortTransaction();
    next(err)
  } finally {
    mongoSession.endSession();
}
};

export const loginUser = async (req, res, next) => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  
  try{
    const {email, password} = req.body;

    if(!email || !password) {
      return res.status(HTTP_STATUS.CONFLICT).json({
        success: true,
        message: "Please provide all the required fields"
      })
    }

    const user = await User.findOne({email});

    if(!user){
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: "User with that email does not exists, please register"
      })
    }

    const isMatch = await comparePassword(password, user.password);

    if(!isMatch) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Invalid email or password"
      })
    }

    const refreshToken = generateToken(user._id, "7d");

    const session = await Session.create({
      user: user._id,
      token: await hashToken(refreshToken),
      ip: req.ip,
      userAgent: req.headers["user-agent"]
    });

    const accessToken = generateToken(user._id, "15m", session._id);

    res.cookie("refreshToken", refreshToken,{
      httpOnly: true,
      securely: true,
      sameSite: "strict",
      maxAge: 7*24*60*60*1000
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Login successfully",
      data: {
        token: accessToken, 
        user: {
          fullname: user.fullname,
          username: user.username,
          dob: user.dob.toISOString()
        }
      }
    });

    await mongoSession.commitTransaction();
    
  } catch (err) {
    await mongoSession.abortTransaction();
    next(err)
  } finally {
    mongoSession.endSession();
}
};

export const getMe = async (req, res, next) => {
  try{
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Authorized user",
      data: {
        user: {
          fullname: user.fullname,
          username: user.username,
          dob: user.dob.toISOString()
        }
      }
    })
  } catch (err){
    next(err)
  }
};

export const rotateToken = async (req, res, next) => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  
  try{
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Token not found"
      });
    }
  
    const decoded = verifyToken(refreshToken);

    const session = await Session.findOne({
      token: await hashToken(refreshToken),
      revoke: false
    }).session(mongoSession);

    if(!session){
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Invalid or expired token"
      });
    }
  
    const accessToken = generateToken(decoded.id, "15m");

    const newRefreshToken = generateToken(decoded.id, "7d");

    session.token = await hashString(newRefreshToken);
    await session.save();
    
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      securely: true,
      sameSite: "strict",
      maxAge: 7*24*60*60*1000
    })
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Tokens refreshed successfully",
      data: {
        token: accessToken
      }
    })

    await mongoSession.commitTransaction();
    
  } catch (err) {
    await mongoSession.abortTransaction();
    next(err);
  } finally {
    mongoSession.endSession();
  }
  
}

export const logoutUser = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Token not found",
      });
    }

    const session = await Session.findOneAndUpdate(
      {
        token: await hashToken(refreshToken),
        revoke: false,
      },
      { $set: { revoke: true } },
      { new: true }
    );

    if (!session) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Invalid token, session not found",
      });
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    const safeSession = {
      _id: session._id,
      user_id: session.user,
      ip: session.ip,
      userAgent: session.userAgent,
      revokedAt: new Date().toISOString()
    }

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Logged out successfully",
      data: {
        session: safeSession,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const logoutAllUsers = async (req, res, next) => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  
  try{
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken) {
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: true,
        message: "Token not found"
      })
    }

    const decoded = verifyToken(refreshToken);

    const session = await Session.updateMany({
      user: decoded.id,
      revoke: false
    },{
      revoke: true
    });

    res.clearCookie("refreshToken");

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Logged out from all devices successfully"
    })
    
  } catch (err) {
    await mongoSession.abortTransaction();
    next(err);
  }finally {
    mongoSession.endSession();
}
}