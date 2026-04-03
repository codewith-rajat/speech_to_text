import express from "express";
import multer from "multer";
import axios from "axios";
import fs from "fs";
import os from 'os';
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import path from "path";
import Transcription from "../models/transcription.js";
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// use memory storage to avoid writing files to disk; we'll store audio in DB
const storage = multer.memoryStorage();
const upload = multer({ storage });

// 🔥 POST route
router.post("/upload", authMiddleware, upload.single("audio"), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const buffer = req.file.buffer;
    const mimetype = req.file.mimetype || 'application/octet-stream';

    // Ensure ffmpeg binary path is set for fluent-ffmpeg
    try { ffmpeg.setFfmpegPath(ffmpegStatic); } catch (e) { /* ignore if already set */ }
    // try to dynamically import ffprobe-static; if it's not installed, continue without crashing
    try {
      const mod = await import('ffprobe-static');
      const ffprobePath = mod?.default?.path || mod?.path;
      if (ffprobePath) {
        try { ffmpeg.setFfprobePath(ffprobePath); } catch (e) { /* ignore */ }
      }
    } catch (e) {
      console.warn('ffprobe-static not available; duration probing will be skipped');
    }

    // write buffer to a temp file so ffprobe can read duration
    const original = req.file.originalname || 'upload';
    let ext = (original.includes('.') ? original.split('.').pop() : null);
    if (!ext) {
      if (mimetype.includes('webm')) ext = 'webm';
      else if (mimetype.includes('ogg')) ext = 'ogg';
      else if (mimetype.includes('mpeg') || mimetype.includes('mp3')) ext = 'mp3';
      else if (mimetype.includes('wav')) ext = 'wav';
      else ext = 'webm';
    }
    const tmpPath = path.join(os.tmpdir(), `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
    await fs.promises.writeFile(tmpPath, buffer);

    // prefer duration provided by client (recorded audio) if present
    let duration = null;
    if (req.body && req.body.duration) {
      const n = Number(req.body.duration);
      duration = Number.isFinite(n) && n > 0 ? n : null;
    }
    // if no client-provided duration, try ffprobe if available
    if (duration == null) {
      try {
        const meta = await new Promise((resolve, reject) => ffmpeg.ffprobe(tmpPath, (err, metadata) => err ? reject(err) : resolve(metadata)));
        duration = meta?.format?.duration ? Number(meta.format.duration) : null;
      } catch (err) {
        console.warn('ffprobe failed:', err && err.message ? err.message : err);
        duration = null;
      }
    }

    // send original buffer directly to Deepgram (with content-type)
    let transcript = '';
    try {
      const response = await axios.post(
        'https://api.deepgram.com/v1/listen',
        buffer,
        { headers: { Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`, 'Content-Type': mimetype } }
      );
      transcript = response.data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
    } catch (err) {
      console.error('Deepgram request failed:', err?.response?.data || err.message || err);
      transcript = '';
    }

    // If Deepgram returned nothing, try converting to 16k mono WAV and resend (better compatibility)
    if (!transcript) {
      try {
        const wavPath = tmpPath + '.conv.wav';
        await new Promise((resolve, reject) => {
          ffmpeg(tmpPath)
            .outputOptions(['-ar 16000', '-ac 1'])
            .toFormat('wav')
            .save(wavPath)
            .on('end', resolve)
            .on('error', reject);
        });
        const convBuf = await fs.promises.readFile(wavPath);
        try {
          const resp2 = await axios.post('https://api.deepgram.com/v1/listen', convBuf, { headers: { Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`, 'Content-Type': 'audio/wav' } });
          transcript = resp2.data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || transcript;
        } catch (err2) {
          console.error('Deepgram retry with converted WAV failed:', err2?.response?.data || err2.message || err2);
        }
        // cleanup converted file
        try { await fs.promises.unlink(wavPath); } catch (e) {}
      } catch (convErr) {
        console.warn('Conversion to WAV failed:', convErr && convErr.message ? convErr.message : convErr);
      }
    }

    // save audio buffer inside DB (avoids keeping files on disk)
    const saved = await Transcription.create({
      filename: original,
      owner: req.user._id,
      audio: { data: buffer, mimetype },
      publicUrl: null,
      text: transcript,
      fileSize: buffer.length,
      duration
    });

    // cleanup tmp file
    try { await fs.promises.unlink(tmpPath); } catch (e) {}

    res.json(saved);
  } catch (err) {
    console.error("Transcription error:", err);
    // include stack when available but keep response small
    const details = err.response?.data || err.message || (err.stack ? err.stack.split('\n').slice(0,5).join('\n') : String(err));
    res.status(500).json({ error: "Transcription failed", details });
  }
});


// 🔥 GET all transcriptions (Day 2 feature but add now)
router.get("/transcriptions", authMiddleware, async (req, res) => {
  // exclude audio buffer from the list response to keep payload small
  const data = await Transcription.find({ owner: req.user._id }).select('-audio').sort({ createdAt: -1 });
  res.json(data);
});

// stream audio buffer for a transcription (protected)
router.get('/transcriptions/:id/audio', authMiddleware, async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await Transcription.findById(id).select('audio owner filename');
    if (!doc) return res.status(404).json({ error: 'Not found' });
    // ensure owner matches
    if (!doc.owner || String(doc.owner) !== String(req.user._id)) return res.status(403).json({ error: 'Forbidden' });
    if (!doc.audio || !doc.audio.data) return res.status(404).json({ error: 'No audio available' });

    const buf = doc.audio.data;
    const mimetype = doc.audio.mimetype || 'application/octet-stream';
    res.set('Content-Type', mimetype);
    res.set('Content-Length', buf.length);
    // suggest filename
    const name = doc.filename || 'recording';
    res.set('Content-Disposition', `inline; filename="${name}"`);
    return res.send(buf);
  } catch (err) {
    console.error('audio stream error', err);
    return res.status(500).json({ error: 'Audio stream failed' });
  }
});

export default router;