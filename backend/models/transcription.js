import mongoose from "mongoose";

const transcriptionSchema = new mongoose.Schema({
  filename: String,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // optional place to store audio in DB when using memory uploads
  audio: {
    data: Buffer,
    mimetype: String
  },
  path: String,
  publicUrl: String,
  fileSize: Number,
  duration: Number,
  text: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// index owner for faster per-user queries
transcriptionSchema.index({ owner: 1 });

export default mongoose.model("Transcription", transcriptionSchema);