import { useState, useRef, useEffect } from "react";
import axios from "axios";
import Auth from './Auth.jsx';

function App() {
  const [auth, setAuth] = useState(() => {
    try { const raw = localStorage.getItem('auth'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  });
  const [audioFile, setAudioFile] = useState(null);
  const [transcriptions, setTranscriptions] = useState([]);
  const [loading, setLoading] = useState(false);

  // backend base (dev). Change if your backend runs elsewhere.
  const API_BASE = "http://localhost:5000";

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  // Fetch existing transcriptions on load
  const fetchTranscriptions = async () => {
    try {
      if (!auth?.token) {
        console.warn('No auth token present; skipping fetchTranscriptions to avoid unauthenticated requests');
        setTranscriptions([]);
        return;
      }

      const headers = { Authorization: `Bearer ${auth.token}` };
      const res = await axios.get(`${API_BASE}/api/transcriptions`, { headers });
      setTranscriptions(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTranscriptions();
  }, [auth]);

  if (!auth) return <Auth onAuth={(data) => { setAuth(data); localStorage.setItem('auth', JSON.stringify(data)); }} />;

  const handleLogout = () => {
    // stop any active media tracks
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch (e) {}
    streamRef.current = null;
    try { mediaRecorderRef.current?.stop(); } catch (e) {}
    mediaRecorderRef.current = null;

    // clear auth from localStorage and state to show login screen
    localStorage.removeItem('auth');
    setAuth(null);
    setTranscriptions([]);
    setAudioFile(null);
  };

  const handleFileChange = (e) => {
    setAudioFile(e.target.files[0]);
  };

  // Accept an optional File param so recorded files can be uploaded immediately
  const handleUpload = async (fileParam) => {
    // if caller passed a DOM event accidentally (e.g., onClick passes event), ignore it
    const isFileLike = (f) => f && (f instanceof File || Object.prototype.toString.call(f) === '[object File]');
    const fileToUpload = isFileLike(fileParam) ? fileParam : audioFile;
    if (!fileToUpload) return alert("Select a file first!");
    setLoading(true);
    const form = new FormData();
    // attempt to compute duration on the client for recorded files (avoids ffprobe dependency)
    const getAudioDuration = (file) => new Promise((resolve) => {
      try {
        const url = URL.createObjectURL(file);
        const audio = new Audio();
        let resolved = false;
        audio.preload = 'metadata';
        audio.src = url;
        audio.addEventListener('loadedmetadata', () => {
          const d = audio.duration;
          resolved = true;
          URL.revokeObjectURL(url);
          resolve(isFinite(d) && d > 0 ? d : null);
        });
        // timeout fallback
        setTimeout(() => {
          if (!resolved) {
            URL.revokeObjectURL(url);
            resolve(null);
          }
        }, 2000);
      } catch (e) { resolve(null); }
    });

    form.append("audio", fileToUpload, fileToUpload.name || 'upload');
    const durationVal = await getAudioDuration(fileToUpload);
    if (durationVal) form.append('duration', String(Math.round(durationVal)));

    try {
  // read token fresh from localStorage in case state is stale (upload may be triggered from recorder callbacks)
  const rawAuth = localStorage.getItem('auth');
  const token = rawAuth ? (() => { try { return JSON.parse(rawAuth).token } catch(e){ return null } })() : null;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await axios.post(`${API_BASE}/api/upload`, form, { headers });
      setTranscriptions([res.data, ...transcriptions]);
      // clear only if we uploaded the current state file
      if (!fileParam) setAudioFile(null);
    } catch (err) {
  console.error('upload error', err);
  const details = err.response?.data || err.response?.data?.details || err.message || String(err);
  console.error('upload error details:', details);
  alert("Upload failed: " + (typeof details === 'string' ? details : JSON.stringify(details)));
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
  audioChunksRef.current = [];
  try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // prefer a browser-supported audio mime
      let options = {};
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/webm")) {
        options.mimeType = "audio/webm";
      } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/ogg")) {
        options.mimeType = "audio/ogg";
      }

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

  mediaRecorder.onstart = () => {};

  mediaRecorder.onpause = () => {};
  mediaRecorder.onresume = () => {};

      mediaRecorder.onstop = async () => {
  // mediaRecorder stopped; chunks collected
        const mime = mediaRecorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mime });
        // compute total bytes
  const totalBytes = audioChunksRef.current.reduce((acc, c) => acc + (c.size || 0), 0);

        const ext = mime.includes("wav") ? "wav" : mime.includes("ogg") ? "ogg" : "webm";
        const file = new File([blob], `recorded.${ext}`, { type: mime });

        if (blob.size === 0 || totalBytes === 0) {
          console.warn('Recorded blob is empty; skipping upload');
          setAudioFile(file);
          // stop tracks just in case
          try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch (e) {}
          streamRef.current = null;
          alert('Recording is empty. Try again or check microphone permissions.');
          return;
        }

        setAudioFile(file);

        // stop all tracks from the stream to free the mic
        try {
          streamRef.current?.getTracks().forEach((t) => t.stop());
        } catch (err) {
          console.warn("Failed to stop tracks:", err);
        }
        streamRef.current = null;

        // upload the freshly created File directly (avoid stale state)
        await handleUpload(file);
      };

  // start recording (no timeslice). Some browsers behave better without a timeslice.
  mediaRecorder.start();
    } catch (err) {
      console.error("Could not start recording:", err);
      alert("Microphone access denied or not available.");
    }
  };

  const stopRecording = () => {
    const mr = mediaRecorderRef.current;
    if (!mr) return;

  // stopRecording called

    // request final data chunk then stop
    try {
      if (mr.state !== "inactive") mr.requestData();
    } catch (err) {
      // some browsers may throw if requestData isn't supported; ignore
      console.warn('requestData error', err);
    }

    try {
      if (mr.state !== "inactive") mr.stop();
    } catch (err) {
      console.warn("Error stopping mediaRecorder:", err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold">Speech-to-Text</h1>
          <div className="text-sm text-gray-600">Record, upload and play transcriptions</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-700">{auth?.email}</div>
          <button onClick={handleLogout} className="bg-red-500 text-white px-3 py-1 rounded-md hover:bg-red-600">Logout</button>
        </div>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="md:col-span-2 bg-white rounded-lg shadow p-4">
          <h2 className="text-lg font-medium mb-3">Transcriptions</h2>
          {audioFile && (
            <div className="mb-4 bg-gray-50 rounded p-3">
              <p className="font-medium">Preview: {audioFile.name}</p>
              <audio className="w-full mt-2" controls src={URL.createObjectURL(audioFile)} />
            </div>
          )}

          <div className="space-y-3">
            {transcriptions.length === 0 && <div className="text-gray-500">No transcriptions yet.</div>}
            {transcriptions.map((t) => (
              <div key={t._id} className="border rounded p-3 bg-white shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{t.filename || 'Uploaded file'}</div>
                    <div className="text-sm text-gray-500">{new Date(t.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="text-sm text-gray-500">{t.duration ? `${Math.floor(t.duration)}s` : ''}</div>
                </div>
                <div className="mt-2">
                  <Playback transcription={t} apiBase={API_BASE} />
                </div>
                <p className="mt-2 text-gray-800">{t.text}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium mb-3">Upload / Record</h3>
          <div className="space-y-3">
            <input className="w-full" type="file" accept="audio/*" onChange={handleFileChange} />
            <button
              className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-60"
              onClick={() => handleUpload()}
              disabled={loading}
            >
              {loading ? "Uploading..." : "Upload"}
            </button>
            <div className="flex gap-2">
              <button
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                onClick={startRecording}
              >
                Record
              </button>
              <button
                className="flex-1 bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600"
                onClick={stopRecording}
              >
                Stop
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function Playback({ transcription, apiBase }) {
  const [src, setSrc] = useState(null);
  const [duration, setDuration] = useState(null);
  const mountedRef = useRef(true);
  const audioRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    // prefer explicit publicUrl
    if (transcription.publicUrl) {
      setSrc(transcription.publicUrl);
      // use server-provided duration if available
      if (transcription.duration) setDuration(Number(transcription.duration));
      return;
    }

    // If we have a DB-stored audio, prefer the protected audio stream endpoint
    if (transcription._id) {
      (async () => {
        try {
          const rawAuth = localStorage.getItem('auth');
          const token = rawAuth ? JSON.parse(rawAuth).token : null;
          if (!token) return;
          const audioUrl = `${apiBase}/api/transcriptions/${transcription._id}/audio`;
          const res = await fetch(audioUrl, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) {
            const arrayBuffer = await res.arrayBuffer();
            // preserve server mime when possible
            const mime = res.headers.get('Content-Type') || 'audio/*';
            const blob = new Blob([arrayBuffer], { type: mime });
            const objectUrl = URL.createObjectURL(blob);
            if (mountedRef.current) setSrc(objectUrl);
            if (transcription.duration) setDuration(Number(transcription.duration));
            return;
          }
        } catch (err) {
          console.error('Protected playback fetch failed', err);
        }
      })();
    }

    // fallback to legacy path/publicUrl logic
    if (!transcription.path) return;

    // normalize path forward slashes
    const normalized = transcription.path.replace(/\\\\/g, '/').replace(/^\//, '');
    const url = `${apiBase}/${normalized}`;

    // if filename has extension, fetch and wrap blob with that mime
    const ext = (transcription.filename || '').split('.').pop();
    if (ext && !normalized.includes('.')) {
      (async () => {
        try {
          const rawAuth = localStorage.getItem('auth');
          const token = rawAuth ? JSON.parse(rawAuth).token : null;
          const fetchOptions = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
          const res = await fetch(url, fetchOptions);
          const arrayBuffer = await res.arrayBuffer();
          const mime = ext === 'mp3' ? 'audio/mpeg' : ext === 'ogg' ? 'audio/ogg' : ext === 'webm' ? 'audio/webm' : 'audio/*';
          const blob = new Blob([arrayBuffer], { type: mime });
          const objectUrl = URL.createObjectURL(blob);
          if (mountedRef.current) setSrc(objectUrl);
          if (transcription.duration) setDuration(Number(transcription.duration));
        } catch (err) {
          console.error('Playback fetch failed', err);
        }
      })();
    } else {
      setSrc(url);
      if (transcription.duration) setDuration(Number(transcription.duration));
    }

    return () => {
      mountedRef.current = false;
      // cleanup object URL if we created one
      if (src && src.startsWith('blob:')) URL.revokeObjectURL(src);
    };
  }, [transcription, apiBase]);

  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;
    const onLoaded = () => {
      if (audioEl.duration && !isNaN(audioEl.duration)) setDuration(audioEl.duration);
    };
    audioEl.addEventListener('loadedmetadata', onLoaded);
    return () => audioEl.removeEventListener('loadedmetadata', onLoaded);
  }, [src]);

  if (!src) return <p className="text-sm text-gray-500">Loading audio...</p>;

  const formatTime = (s) => {
    if (!s || isNaN(s)) return '0:00';
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    const min = Math.floor(s / 60);
    return `${min}:${sec}`;
  };

  return (
    <div className="space-y-1">
      <audio ref={audioRef} controls className="w-full" src={src} />
      <div className="text-sm text-gray-600">Duration: {duration ? formatTime(duration) : '0:00'}</div>
    </div>
  );
}

export default App;