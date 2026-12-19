import mongoose from "mongoose";

const urlSchema = new mongoose.Schema({
  url: {
    required: true,
    type: String,
    unique: true,
  },
  id: {
    required: true,
    type: String,
    unique: true,
  },
});

const URL = mongoose.model("URL", urlSchema);

export default URL;