import mongoose from "mongoose";

const sessionSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    token: {
      type: String,
      required: true,
      default: null
    },
    ip: {
      type: String,
      required: true
    },
    userAgent: {
      type: String,
      required: true
    },
    revoke: {
      type: Boolean,
      default: false
    }
},
  {
    timestamps: true
  }
);

const Session = mongoose.model("Session", sessionSchema);
export default Session;