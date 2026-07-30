const mongoose = require("mongoose");


const userSchema = new mongoose.Schema(
  {
    first_name: {
      type: String,
      required: true,
   
    },

    last_name: {
      type: String,
      required: true,
   
    },

    email: {
      type: String,
      required: true,
   
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,

    },

    is_verified: {
      type: Boolean,
      default: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    
    refreshToken: {
      type: String,
      
    },

    lastLogin: {
      type: Date,
    },

    tokenVersion: {
      type: Number,
      default: 0, 
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);



module.exports = mongoose.model("user", userSchema);