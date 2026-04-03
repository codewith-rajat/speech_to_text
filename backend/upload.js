import axios from "axios";
import FormData from "form-data";
import fs from "fs";

// Path to your local audio file
const filePath = "./harvard.wav"; // change to your file

async function uploadAudio() {
  try {
    // Read the file
    const file = fs.createReadStream(filePath);

    // Create form-data
    const form = new FormData();
    form.append("audio", file, "harvard.wav"); // "audio" = backend key

    // Send POST request to local backend
    const response = await axios.post(
      "http://localhost:5000/api/upload",
      form,
      {
        headers: form.getHeaders(), // important
      }
    );

    console.log("✅ Response:", response.data);
  } catch (err) {
    console.error("❌ Error:", err.response?.data || err.message);
  }
}

uploadAudio();