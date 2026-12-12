import mongoose from "mongoose";

const userSchema = mongoose.Schema(
  {
    fullname: {
      type: String,
      maxlength: [70, "Name cannot be more than 10 letters"],
    },
    username: {
      type: String,
      rquired: [true, "Username is required"],
      lowercase: true,
      trim: true,
      minlength: [3, "Username must be 3 letters long"],
      maxlength: [30, "Username cannot be more than 30 letters"],
      index: false
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
      trim: true,
      index: true
    },
    password: {
      type: String,
      required: [true, "Password is required"]
    },
    dob: {
      type: Date,
      required: [true, "Date of Birth is required"],
      validate: {
        validator: (value) => value <= new Date(),
        message: 'Date of birth cannot be in the future',
      }
    },
    role: {
      type: String,
      enum: ["user", "manager", "admin"],
      default: "user",
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);
export default User;